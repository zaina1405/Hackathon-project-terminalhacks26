import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";
import { openCookieSettings } from "@/components/CookieBanner";
import { btn } from "@/lib/ui";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie policy — QuackBack" },
      { name: "description", content: "The cookie choices QuackBack asks for, what they record, and how to change them." },
      { property: "og:title", content: "Cookie policy — QuackBack" },
      { property: "og:description", content: "The cookie choices QuackBack asks for, what they record, and how to change them." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Cookies,
});

const sections: { h: string; p: string[] }[] = [
  {
    h: "The short version",
    p: [
      "This site sets one strictly necessary cookie and asks you before it records clicks and other actions. You can change your choice at any time with the button at the bottom of this page or the Cookie settings link in the footer.",
    ],
  },
  {
    h: "What we ask about",
    p: [
      "Analytics, provided by Lovable. It tells us which pages people visit and which buttons and links they click, so we can see what to fix.",
      "We record nothing else. This site runs no advertising cookies and no ad tags.",
    ],
  },
  {
    h: "When we record",
    p: [
      "Where we ask first, we record clicks and other actions only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them.",
      "Your choice is saved in your browser for 6 months after you reject and 12 months after you accept.",
      "We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.",
    ],
  },
  {
    h: "What the analytics tool does",
    p: [
      "It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us. Lovable's privacy policy (https://lovable.dev/privacy) explains how it handles it.",
      "It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.",
    ],
  },
  {
    h: "The cookie our hosting sets",
    p: [
      "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
    ],
  },
  {
    h: "Your cookie choice and other stored data",
    p: [
      "Your answer is saved in your browser's local storage under the name cookie_consent_analytics, so we don't ask again until it expires. Your sign-in, Sam's look and your app settings are stored in local storage too, as the privacy policy explains.",
      "This page also loads its fonts from Google Fonts. To deliver them, Google sees the request that fetches them, including your IP address. That happens whatever you choose here.",
    ],
  },
  {
    h: "Changing your choice",
    p: [
      "Open Cookie settings and save a new answer whenever you like. Clearing your browser's site data removes your choice and the app's saved settings, and the banner asks you again.",
    ],
  },
];

function Cookies() {
  return (
    <LegalPage
      label="Legal"
      title="Cookie policy"
      updated="Last updated November 28, 2026"
      sections={sections}
      actions={
        <>
          <button type="button" onClick={openCookieSettings} className={btn.primary}>Cookie settings</button>
          <Link to="/privacy" className={btn.outline}>Privacy policy</Link>
          <Link to="/" className={btn.outline}>Back to QuackBack</Link>
        </>
      }
    />
  );
}
