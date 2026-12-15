// Zumik o'yinini istalgan joydan ochish (internet bo'lsa ham)
export const ZUMIK_GAME_EVENT = 'zumo:open-game';
export const openZumikGame = () => window.dispatchEvent(new Event(ZUMIK_GAME_EVENT));
