const forest = {
  light: {
    background: "#F6F4EF",
    surface: "#FFFEFA",
    surfaceSoft: "#E8EEE8",
    text: "#243028",
    secondary: "#647168",
    border: "#DEE5DE",
    accent: "#315F4E",
    accentText: "#FFFFFF",
    warm: "#C3A17B",
    warmText: "#243028",
    danger: "#B64D46",
    dangerButton: "#A73E38",
    success: "#315F4E",
  },
  dark: {
    background: "#171D19",
    surface: "#222A24",
    surfaceSoft: "#303E34",
    text: "#F3F1E8",
    secondary: "#B1B9B0",
    border: "#425147",
    accent: "#A7C5B0",
    accentText: "#16201A",
    warm: "#C3A17B",
    warmText: "#243028",
    danger: "#F0A098",
    dangerButton: "#9E4039",
    success: "#A7C5B0",
  },
};

export type ThemeColors = Record<keyof typeof forest.light, string>;

const petrol = {
  light: {
    ...forest.light,
    background: "#F5F5DC",
    surface: "#FFFEF4",
    surfaceSoft: "#E0EBE7",
    text: "#18363B",
    secondary: "#4C6567",
    border: "#C8D6D0",
    accent: "#084C61",
    success: "#256454",
  },
  dark: {
    ...forest.dark,
    background: "#10262E",
    surface: "#18343D",
    surfaceSoft: "#244651",
    text: "#F5F5DC",
    secondary: "#B9CDCC",
    border: "#426471",
    accent: "#9BD6E0",
    accentText: "#10262E",
    success: "#A7D9C4",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

const cobalt = {
  light: {
    ...forest.light,
    background: "#F2F5FF",
    surface: "#FFFFFF",
    surfaceSoft: "#E4EBFF",
    text: "#1B2647",
    secondary: "#4E5C7E",
    border: "#CED9F5",
    accent: "#2447CF",
  },
  dark: {
    ...forest.dark,
    background: "#151D34",
    surface: "#202B46",
    surfaceSoft: "#2C3D66",
    text: "#EDF1FF",
    secondary: "#BEC9E8",
    border: "#45567C",
    accent: "#A9BAFF",
    accentText: "#151D34",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

const iris = {
  light: {
    ...forest.light,
    background: "#F7F2FC",
    surface: "#FFFCFF",
    surfaceSoft: "#EFE3FA",
    text: "#352243",
    secondary: "#65536F",
    border: "#E1D2EB",
    accent: "#703CAF",
  },
  dark: {
    ...forest.dark,
    background: "#22182F",
    surface: "#302640",
    surfaceSoft: "#49375B",
    text: "#F7EFFF",
    secondary: "#D0BFD9",
    border: "#5C4B70",
    accent: "#DBB5FF",
    accentText: "#22182F",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

const terracotta = {
  light: {
    ...forest.light,
    background: "#FFF5EC",
    surface: "#FFFCF8",
    surfaceSoft: "#F8E5D8",
    text: "#402A22",
    secondary: "#6E5449",
    border: "#E8D4C7",
    accent: "#AB471C",
  },
  dark: {
    ...forest.dark,
    background: "#291D1A",
    surface: "#382824",
    surfaceSoft: "#523A31",
    text: "#FFF0E6",
    secondary: "#DEC4B6",
    border: "#6C5046",
    accent: "#FFBB94",
    accentText: "#291D1A",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

const ink = {
  light: {
    background: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceSoft: "#F2F2F2",
    text: "#111111",
    secondary: "#575757",
    border: "#D6D6D6",
    accent: "#000000",
    accentText: "#FFFFFF",
    warm: "#E6E6E6",
    warmText: "#111111",
    danger: "#303030",
    dangerButton: "#303030",
    success: "#303030",
  },
  dark: {
    background: "#000000",
    surface: "#121212",
    surfaceSoft: "#222222",
    text: "#F5F5F5",
    secondary: "#B8B8B8",
    border: "#434343",
    accent: "#FFFFFF",
    accentText: "#000000",
    warm: "#D9D9D9",
    warmText: "#111111",
    danger: "#D8D8D8",
    dangerButton: "#D8D8D8",
    success: "#D8D8D8",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

const graphite = {
  light: {
    ...ink.light,
    background: "#F7F7F7",
    surfaceSoft: "#EDEDED",
    text: "#262626",
    secondary: "#626262",
    accent: "#262626",
  },
  dark: {
    ...ink.dark,
    background: "#181818",
    surface: "#242424",
    surfaceSoft: "#303030",
    text: "#F1F1F1",
    secondary: "#BCBCBC",
    border: "#505050",
    accent: "#E7E7E7",
    accentText: "#181818",
  },
} satisfies Record<keyof typeof forest, ThemeColors>;

export const defaultPalettes = {
  forest: { ...forest, zh: "经典森林绿", en: "Classic forest green" },
  petrol: { ...petrol, zh: "石油蓝与米色", en: "Petrol blue and beige" },
  cobalt: { ...cobalt, zh: "钴蓝与雾白", en: "Cobalt and mist white" },
  iris: { ...iris, zh: "鸢尾紫与浅紫", en: "Iris and lavender" },
  terracotta: { ...terracotta, zh: "赤陶橙与暖白", en: "Terracotta and warm white" },
  ink: { ...ink, zh: "极简黑白", en: "Pure black and white", monochrome: true },
  graphite: { ...graphite, zh: "石墨灰与瓷白", en: "Graphite and porcelain", monochrome: true },
};
export type DefaultPalette = keyof typeof defaultPalettes;
export const defaultPaletteIds = Object.keys(defaultPalettes) as DefaultPalette[];

export function isDefaultPalette(value: unknown): value is DefaultPalette {
  return typeof value === "string" && Object.hasOwn(defaultPalettes, value);
}
