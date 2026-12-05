const KEY = "sang-theme";
export function isDark() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}
export function setDark(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem(KEY, dark ? "dark" : "light");
}
/** Inline script run before paint so the saved theme applies without a flash. */
export const themeScript = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;
