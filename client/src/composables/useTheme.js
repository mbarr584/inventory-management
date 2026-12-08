import { ref } from "vue";

const KEY = "theme";
const stored =
  typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
const theme = ref(stored === "light" ? "light" : "dark");

const apply = () =>
  document.documentElement.setAttribute("data-theme", theme.value);
apply();

export function useTheme() {
  const toggleTheme = () => {
    theme.value = theme.value === "dark" ? "light" : "dark";
    localStorage.setItem(KEY, theme.value);
    apply();
  };
  return { theme, toggleTheme };
}
