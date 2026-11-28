/** The one place the study service address is read. Unset = scripted demo data in the browser. */
export const API_BASE_URL = ((import.meta.env["VITE_API_URL"] as string | undefined) ?? "").replace(/\/$/, "");
