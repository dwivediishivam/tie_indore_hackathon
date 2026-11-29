export const THEMES = { red: "#b50510", saffron: "#a94f00", green: "#1b6b42", blue: "#1c4f91" } as const;
export const themeColor = (theme?: keyof typeof THEMES) => THEMES[theme ?? "red"];
