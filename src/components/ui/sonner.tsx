"use client";

import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

export const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-slate-900 group-[.toaster]:border-slate-200 group-[.toaster]:shadow-lg group-[.toaster]:font-sans",
          description: "group-[.toast]:text-slate-500 text-xs",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-white text-xs font-medium px-3 py-1.5 rounded",
          cancelButton:
            "group-[.toast]:bg-slate-100 group-[.toast]:text-slate-600 text-xs px-3 py-1.5 rounded",
        },
      }}
      {...props}
    />
  );
};
