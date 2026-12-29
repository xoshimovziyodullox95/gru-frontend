const DEFAULT_TITLE = document.title;

/** Brauzer/qidiruv sarlavhasi: "Santexnik | ZUMO". Bo'sh bo'lsa — saytning asosiy sarlavhasi. */
export function setPageTitle(name) {
  document.title = name ? `${name} | ZUMO` : DEFAULT_TITLE;
}
