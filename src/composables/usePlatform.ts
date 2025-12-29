import { computed } from 'vue';

/**
 * Platform detection composable for Tauri apps
 * Detects whether the app is running in Tauri, and on which platform
 */
export function usePlatform() {
    const isTauri = computed(() => '__TAURI__' in window);

    const platform = computed(() => {
        if (!isTauri.value) {
            return 'web';
        }

        // Check platform using Tauri's internal API if available
        const tauri = (window as any).__TAURI__;
        if (tauri?.os) {
            return tauri.os.platform;
        }

        // Fallback: detect based on user agent or other indicators
        const ua = navigator.userAgent.toLowerCase();
        if (ua.includes('android')) return 'android';
        if (ua.includes('iphone') || ua.includes('ipad')) return 'ios';
        if (ua.includes('win')) return 'windows';
        if (ua.includes('mac')) return 'macos';
        if (ua.includes('linux')) return 'linux';

        return 'unknown';
    });

    const isDesktop = computed(() =>
        ['windows', 'macos', 'linux'].includes(platform.value)
    );

    const isMobile = computed(() =>
        ['android', 'ios'].includes(platform.value)
    );

    const isWeb = computed(() => platform.value === 'web');

    const isAndroid = computed(() => platform.value === 'android');
    const isIOS = computed(() => platform.value === 'ios');
    const isWindows = computed(() => platform.value === 'windows');
    const isMacOS = computed(() => platform.value === 'macos');
    const isLinux = computed(() => platform.value === 'linux');

    return {
        isTauri,
        platform,
        isDesktop,
        isMobile,
        isWeb,
        isAndroid,
        isIOS,
        isWindows,
        isMacOS,
        isLinux,
    };
}
