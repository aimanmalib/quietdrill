import { notFound } from "next/navigation";

// Any address no other page claims lands here, so Next renders the 404 as a page: the headers proxy.ts sets stay on it.
// Without this route Next's router answers the 404 itself and replaces Cache-Control, dropping `no-transform`,
// and the CDN in front is then free to compress the page and inject its own script into it.
export default function Missing() {
  notFound();
}
