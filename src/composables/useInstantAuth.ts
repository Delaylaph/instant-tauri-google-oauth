import { ref, computed, onUnmounted } from 'vue';
import { db } from '../lib/db';
import { usePlatform } from './usePlatform';

export interface AuthUser {
    id: string;
    email: string | null | undefined;
}

export interface AuthState {
    isLoading: boolean;
    isAuthenticated: boolean;
    user: AuthUser | null;
    error: string | null;
}

export function useInstantAuth() {
    const { isTauri, isDesktop } = usePlatform();

    const state = ref<AuthState>({
        isLoading: true,
        isAuthenticated: false,
        user: null,
        error: null,
    });

    // Subscribe to auth state changes
    const unsubscribe = db.subscribeAuth((auth) => {
        state.value.isLoading = false;

        if (auth.error) {
            state.value.error = auth.error.message;
            state.value.isAuthenticated = false;
            state.value.user = null;
        } else if (auth.user) {
            state.value.isAuthenticated = true;
            state.value.user = {
                id: auth.user.id,
                email: auth.user.email,
            };
            state.value.error = null;
        } else {
            state.value.isAuthenticated = false;
            state.value.user = null;
            state.value.error = null;
        }
    });

    let unlistenTauriDeepLink: (() => void) | null = null;

    const cleanupListeners = () => {
        if (unlistenTauriDeepLink) {
            unlistenTauriDeepLink();
            unlistenTauriDeepLink = null;
        }
    };

    onUnmounted(() => {
        unsubscribe();
        cleanupListeners();
    });

    // Sign in with Google OAuth using Web Redirect flow
    // This uses createAuthorizationURL which opens the browser for OAuth
    // and handles the redirect callback automatically
    async function signInWithGoogle() {
        state.value.isLoading = true;
        state.value.error = null;

        try {
            const clientName = import.meta.env.VITE_GOOGLE_CLIENT_NAME || 'google-web';

            let redirectURL = window.location.href;
            if (isTauri.value) {
                redirectURL = 'instant-tauri://auth/callback';
            }

            // Create the authorization URL using InstantDB
            const url = db.auth.createAuthorizationURL({
                clientName,
                redirectURL,
            });

            if (isTauri.value) {
                // Tauri Flow
                
                try {
                    // Cleanup any existing listeners from previous attempts
                    cleanupListeners();

                    // Dynamic imports for Tauri plugins
                    const { openUrl } = await import('@tauri-apps/plugin-opener');
                    const { onOpenUrl, getCurrent } = await import('@tauri-apps/plugin-deep-link');

                    const processedCodes = new Set<string>();

                    // Function to handle the deep link URL
                    const handleDeepLink = async (deepLink: string) => {
                        try {
                            const urlObj = new URL(deepLink);
                            // InstantDB returns id_token in query params
                            const idToken = urlObj.searchParams.get('id_token') || urlObj.hash.split('id_token=')[1]?.split('&')[0];
                            const code = urlObj.searchParams.get('code');

                            if (code) {
                                if (processedCodes.has(code)) {
                                    return;
                                }
                                processedCodes.add(code);

                                try {
                                     // CAST: InstantDB SDK might not explicitly type exchangeOAuthCode in all versions
                                    const result = await (db.auth as any).exchangeOAuthCode({ code });
                                    if (result?.user) {
                                        state.value.isAuthenticated = true;
                                        state.value.user = result.user;
                                    }
                                } catch (ex) {
                                    console.error('Exchange failed:', ex);
                                    state.value.error = 'Exchange failed';
                                }
                                state.value.isLoading = false;
                                cleanupListeners(); // Cleanup after success
                                return;
                            }

                            if (idToken) {
                                // Fallback for idToken flow (Implicit grant)
                                const result = await db.auth.signInWithIdToken({
                                    idToken,
                                    clientName,
                                });

                                if ('user' in result) {
                                    state.value.isAuthenticated = true; // subscribeAuth will update too
                                    state.value.isLoading = false;
                                }
                                cleanupListeners(); // Cleanup after success
                            }
                        } catch (err) {
                            console.error('Error handling deep link:', err);
                            state.value.error = 'Failed to process login callback';
                            state.value.isLoading = false;
                            cleanupListeners(); // Cleanup on error
                        }
                    };

                    const initialUrls = await getCurrent();
                    if (initialUrls) {
                        for (const u of initialUrls) {
                            if (u.includes('instant-tauri://auth/callback')) {
                                handleDeepLink(u);
                            }
                        }
                    }

                    // Listen for deep links via official plugin
                    const unlistenPlugin = await onOpenUrl((urls) => {
                        for (const u of urls) {
                            if (u.includes('instant-tauri://auth/callback')) {
                                handleDeepLink(u);
                            }
                        }
                    });

                    // Listen for deep links via single-instance manual emission (desktop only)
                    // Mobile doesn't use single-instance plugin
                    let unlistenManual: (() => void) | null = null;
                    if (isDesktop.value) {
                        try {
                            const { listen } = await import('@tauri-apps/api/event');
                            // listen returns a Promise<UnlistenFn>
                            unlistenManual = await listen<string>('deep-link-received', (event) => {
                                handleDeepLink(event.payload);
                            });
                        } catch (e) {
                            console.warn('Could not set up manual deep link listener:', e);
                        }
                    }

                    // Store cleanup function
                    unlistenTauriDeepLink = () => {
                        if (unlistenPlugin) unlistenPlugin();
                        if (unlistenManual) unlistenManual();
                    };

                    // Open the browser
                    await openUrl(url);

                    // We don't return true/false immediately because flow is async via callback
                    // But we can set loading state
                    return true;

                } catch (e) {
                    console.error('Tauri deep link/opener error:', e);
                    // Fallback to old shell or window.open?
                    // shell.open is deprecated.
                    window.open(url, '_blank');
                    return true;
                }
            }

            // For web: redirect in same window
            window.location.href = url;
            return true;
        } catch (error) {
            console.error('Failed to initiate Google sign in:', error);
            state.value.error = error instanceof Error ? error.message : 'Failed to sign in with Google';
            state.value.isLoading = false;
            return false;
        }
    }

    // Sign out
    async function signOut() {
        state.value.isLoading = true;
        state.value.error = null;
        try {
            await db.auth.signOut();
        } catch (error) {
            state.value.error = error instanceof Error ? error.message : 'Failed to sign out';
        } finally {
            state.value.isLoading = false;
        }
    }

    return {
        state: computed(() => state.value),
        isLoading: computed(() => state.value.isLoading),
        isAuthenticated: computed(() => state.value.isAuthenticated),
        user: computed(() => state.value.user),
        error: computed(() => state.value.error),
        signInWithGoogle,
        signOut,
    };
}
