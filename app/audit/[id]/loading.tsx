"use client";

import { usePrefs } from "@/components/prefs";

export default function Loading() {
  return <LoadingStatus />;
}

function LoadingStatus() {
  const { t } = usePrefs();
  return <p role="status" className="py-8 text-lg">{t.opening}</p>;
}
