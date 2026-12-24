import { useEffect, useState } from "react";

/** A short message at the bottom of the screen. */
export function useToast(): [toast: React.ReactNode, say: (text: string) => void] {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => { setText(""); }, 3200);
    return () => { clearTimeout(timer); };
  }, [text]);
  return [text && <p className="toast" role="status">{text}</p>, setText];
}

export function download(name: string, type: string, content: BlobPart): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 1000);
}
