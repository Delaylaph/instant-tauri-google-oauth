// Docs: https://www.instantdb.com/docs/permissions

import type { InstantRules } from "@instantdb/core";

const rules = {
    "$default": {
        "allow": { "$default": "false" }
    },

    "$users": {
        "allow": {
            "view": "isOwner",
            "create": "auth.id != null",
            "update": "isOwner",
            "delete": "isOwner"
        },
        "bind": ["isOwner", "auth.id != null && auth.id == data.id"],
    },
    
} satisfies InstantRules;

export default rules;
