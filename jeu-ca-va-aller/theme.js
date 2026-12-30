// Les couleurs du jeu. Pour changer d'ambiance : une seule ligne, CHOIX.
// env : décor dessiné par game.js. obj : dessins de sprites.js. Chaque ligne remplace la couleur d'origine (nuit bleue).
const CHOIX = 'soir';
const VIF = { // objets plus francs, communs aux nouvelles ambiances
  '#5b78cf': '#2f86ff', '#2f4a96': '#1a56cf', '#8a5a8f': '#2fcf74', '#5b3767': '#128f58', '#7d88a8': '#ff5470', '#525c80': '#c92c50', '#ee9440': '#ff8f1f', '#b8602f': '#dd5f0c',
  '#c8763f': '#ff9d2e', '#8d4a36': '#d9641a', '#de8c50': '#ffb648', '#a85f38': '#e07a1e', '#f2b544': '#ffcb1f', '#c9822f': '#ee9a00', '#4f9f8d': '#2fcf74', '#2f6f72': '#128f58', '#3f8f86': '#27c06c', '#275f6b': '#0f8257',
  '#1fd1c1': '#0fe0c8', '#17a99d': '#08b8a8', '#17857f': '#04897f', '#ff7d5a': '#ff4a4a', '#f2a23c': '#ffab1f', '#3d4362': '#3a3563', '#262b4a': '#252048', '#33407e': '#3c2c8c', '#22306b': '#271c66',
  '#59617f': '#5b9dff', '#8f95bb': '#8f95bb'
};
// un dessin peut avoir ses propres couleurs : carreaux dorés, sac jaune, jean clair
const OR = { '#1fd1c1': '#ffd21f', '#fff0d6': '#fffbe0', '#17857f': '#ff8a1f' }, SAC = { ...VIF, '#c8763f': '#ffc21f', '#8d4a36': '#f08c00', '#de8c50': '#ffdc5e', '#a85f38': '#f5a300' }, INES = { ...SAC, '#3d4362': '#2f63d6' };
const SEUL = { voit: { '#8a5a8f': '#ffd21f', '#5b3767': '#f09a00' }, piece: OR, bag: SAC, bBag: SAC, torso: INES, bTorso: INES, heel: INES, shoe: INES };
const TENUES = [['Corail', '#ff5468', '#d32a52', '#a01c42'], ['Safran', '#ffc21f', '#ee8f00', '#b86500'], ['Menthe', '#1fdcae', '#06a585', '#057a68'], ['Bleu roi', '#3d8bff', '#1a56cf', '#123a96']];
const THEMES = {
  nuit: { env: {}, obj: {}, nuit: 1 },
  soir: { // coucher de soleil
    env: { '#1a2562': '#4a1d96', '#22327c': '#8a2aa8', '#2f4596': '#e23f8d', '#4a55a8': '#ff8455', '#cfd8ff': '#ffe6ff', '#ffe3b0': '#fff0a0', '#f6c98a': '#ffd23f', '#1b2c70': '#8a2f9e', '#33479c': '#e8668f',
      '#7f8ccb': '#7b55d6', '#8996d3': '#8761e2', '#a9e4f2': '#8ff0ff', '#22357c': '#3b1c8c', '#1fd1c1': '#0fe0c8', '#fff0d6': '#ffe45c', '#17857f': '#ff4f8b', '#17a99d': '#08b8a8',
      '#c9d0ee': '#ffe9c9', '#8f9bd0': '#ffb27a', '#aab4e4': '#ffc48f', '#7581c2': '#f2836b', '#d9cfe6': '#ffd3dc', '#a294c4': '#f08fb0', '#b7c6ea': '#fff6e2', '#7f92cc': '#ffc68c', '#e9ecfb': '#fffaf0', '#c5cdf0': '#ffe0b8', '#22306b': '#5a2a9c', '#ffd27a': '#ffe45c', '#ee9440': '#ff6a3d' },
    obj: { ...VIF, '#3a52a8': '#b03a9c', '#2f4596': '#96309a', '#16204f': '#6d2288', '#c9d0ee': '#ffe9c9', '#8f9bd0': '#ffb27a', '#e9ecfb': '#fffaf0' }
  },
  jour: { // plein soleil sur Alger la Blanche
    env: { '#1a2562': '#1592f5', '#22327c': '#3fb0ff', '#2f4596': '#7fd0ff', '#4a55a8': '#c9efff', '#cfd8ff': '#3fb0ff', '#ffe3b0': '#fff3a6', '#f6c98a': '#ffdc3d', '#1b2c70': '#1677e0', '#33479c': '#a5dcfa',
      '#7f8ccb': '#f6cf94', '#8996d3': '#fbdba8', '#a9e4f2': '#6fe0ff', '#22357c': '#1458d6', '#1fd1c1': '#0fe0c8', '#fff0d6': '#ffffff', '#17857f': '#ffcb1f', '#17a99d': '#0a9fe0',
      '#c9d0ee': '#ffffff', '#8f9bd0': '#cfe2f7', '#aab4e4': '#fff1d6', '#7581c2': '#f2cf9c', '#d9cfe6': '#ffc2ae', '#a294c4': '#f0917c', '#b7c6ea': '#dff3ff', '#7f92cc': '#a5d3f5', '#e9ecfb': '#ffffff', '#c5cdf0': '#e4effa', '#22306b': '#1a63d8', '#ffd27a': '#35a6ff', '#ee9440': '#ff6a3d', '#ffe0b8': '#ffd9c2' },
    obj: { ...VIF, '#3a52a8': '#bfe3fa', '#2f4596': '#a3d3f5', '#16204f': '#6fb2e6', '#c9d0ee': '#ffffff', '#8f9bd0': '#cfe2f7', '#e9ecfb': '#ffffff' }
  },
  fete: { // nuit de fête, très saturée
    env: { '#1a2562': '#160a52', '#22327c': '#2c1185', '#2f4596': '#5a16b0', '#4a55a8': '#c02bb8', '#cfd8ff': '#ffffff', '#ffe3b0': '#fff0a0', '#f6c98a': '#ffd23f', '#1b2c70': '#2a0f7c', '#33479c': '#6a22b4',
      '#7f8ccb': '#3a3fc4', '#8996d3': '#454bd8', '#a9e4f2': '#5fe8ff', '#22357c': '#170f5c', '#1fd1c1': '#0fe0c8', '#fff0d6': '#ffe45c', '#17857f': '#ff3f9b', '#17a99d': '#08b8a8',
      '#c9d0ee': '#8d7bff', '#8f9bd0': '#5b45d6', '#aab4e4': '#ff7fc0', '#7581c2': '#c93f9a', '#d9cfe6': '#ffb46b', '#a294c4': '#e0703f', '#b7c6ea': '#5fb8ff', '#7f92cc': '#2f74d8', '#e9ecfb': '#fff6e6', '#c5cdf0': '#d9c8ff', '#22306b': '#2a1470', '#ffd27a': '#ffe45c', '#ee9440': '#ff6a3d' },
    obj: { ...VIF, '#3a52a8': '#3d1a9c', '#2f4596': '#311488', '#16204f': '#200c62', '#c9d0ee': '#8d7bff', '#8f9bd0': '#5b45d6', '#e9ecfb': '#fff6e6' }
  }
};
const TH = THEMES[new URLSearchParams(location.search).get('couleurs')] || THEMES[CHOIX], C = h => TH.env[h] || h, paint = (s, n) => { const o = TH.nuit ? {} : SEUL[n.replace(/_s$/, '')] || TH.obj; return s.replace(/#[0-9a-f]{6}/g, h => o[h] || TH.obj[h] || h); };
if (!TH.nuit) document.documentElement.className = 'vif';
