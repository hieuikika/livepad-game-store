# LivePad game SDK v1 (proposed)

Runtime ZIP contains game.json, index.html, assets and local JS. Game registers handlers with window.LivePadGame.register(action, handler). Host dispatches {action, count, eventId, params}. All actions must appear in game.json. Host integration pending.

Catalog contains a list of games with version, package URL, bytes and SHA-256. Only distribute licensed runtime assets.
