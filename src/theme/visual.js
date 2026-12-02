// Color Block visual system — single source of truth.
// Keep these values stable so every level and future UI element shares one style.
export const VISUAL = Object.freeze({
  colors: Object.freeze({
    background: 0xF3F6FB,
    backdrop: 0xDCE8F5,
    ink: 0x26364A,
    muted: 0x7D8CA0,
    title: 0x8291A5,
    level: 0x718198,
    footer: 0x98A5B5,
    boardShadow: 0xB9C7D8,
    boardFrame: 0xE2EAF3,
    boardCell: 0xF7F9FC,
    gridLine: 0xD8E1EC,
    white: 0xFFFFFF,
    buttonShadow: 0xAAB8C8,
    buttonIdle: 0xE4EAF2,
    buttonBorder: 0xD7E0EA,
    buttonText: 0x34465D,
    buttonDisabledText: 0xA3AFBD,
    pieceShadow: 0x7D8CA0,
    titleText: '#8291A5',
    subtitleText: '#26364A',
    levelText: '#718198',
    messageText: '#7D8CA0',
    footerText: '#98A5B5',
    buttonTextHex: '#34465D',
    buttonDisabledTextHex: '#A3AFBD'
  }),
  piecePalette: Object.freeze({
    red: '#F05263',
    blue: '#3289E8',
    green: '#32B978',
    yellow: '#F2B83F',
    purple: '#9367D8',
    orange: '#F28A3B',
    cyan: '#35C1CF'
  }),
  geometry: Object.freeze({
    boardOuterRadius: 19,
    boardFrameRadius: 18,
    boardInnerRadius: 12,
    pieceRadius: 10,
    pieceInset: 3,
    buttonWidth: 116,
    buttonHeight: 42,
    buttonRadius: 14,
    maxCellSize: 66,
    minCellSize: 34
  }),
  typography: Object.freeze({
    family: 'Arial, sans-serif',
    titleSize: '14px',
    subtitleSize: '30px',
    bodySize: '14px',
    messageSize: '13px',
    footerSize: '12px',
    buttonSize: '14px'
  })
});

export const pieceColor = (name) => VISUAL.piecePalette[name] ?? VISUAL.piecePalette.blue;
