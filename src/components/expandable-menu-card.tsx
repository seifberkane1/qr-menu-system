"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOutsideClick } from "@/hooks/use-outside-click";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  subcategory: string | null;
  isAvailable: boolean;
}

interface ExpandableMenuCardProps {
  items: MenuItem[];
}

export default function ExpandableMenuCard({ items }: ExpandableMenuCardProps) {
  const [active, setActive] = useState<MenuItem | null>(null);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActive(null);
      }
    }

    if (active) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active]);

  useOutsideClick(ref, () => setActive(null));

  return (
    <>
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 h-full w-full z-10"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {active ? (
          <div className="fixed inset-0 grid place-items-center z-[100]">
            <motion.button
              key={`button-${active.id}-${id}`}
              layout
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
                transition: {
                  duration: 0.05,
                },
              }}
              className="flex absolute top-2 right-2 lg:hidden items-center justify-center bg-white rounded-full h-6 w-6 shadow-lg"
              onClick={() => setActive(null)}
            >
              <CloseIcon />
            </motion.button>
            <motion.div
              layoutId={`card-${active.id}-${id}`}
              ref={ref}
              className="w-full max-w-[500px] h-full md:h-fit md:max-h-[90%] flex flex-col bg-white dark:bg-neutral-900 sm:rounded-3xl overflow-hidden"
            >
              {active.imageUrl && (
                <motion.div layoutId={`image-${active.id}-${id}`}>
                  <img
                    width={500}
                    height={400}
                    src={active.imageUrl}
                    alt={active.name}
                    className="w-full h-80 lg:h-80 sm:rounded-tr-lg sm:rounded-tl-lg object-cover object-center"
                  />
                </motion.div>
              )}

              <div>
                <div className="flex justify-between items-start p-4">
                  <div className="flex-1">
                    <motion.h3
                      layoutId={`title-${active.id}-${id}`}
                      className="font-semibold text-neutral-900 dark:text-neutral-100 text-xl mb-2"
                    >
                      {active.name}
                    </motion.h3>
                    {active.description && (
                      <motion.p
                        layoutId={`description-${active.id}-${id}`}
                        className="text-neutral-600 dark:text-neutral-400 text-sm leading-relaxed"
                      >
                        {active.description}
                      </motion.p>
                    )}
                  </div>

                  <motion.div
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="ml-4 px-4 py-2 text-lg rounded-lg font-bold bg-green-500 text-white whitespace-nowrap"
                  >
                    {Number(active.price).toFixed(2)} ETB
                  </motion.div>
                </div>
                
                {!active.isAvailable && (
                  <div className="px-4 pb-4">
                    <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm">
                      Currently unavailable
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <motion.div
            layoutId={`card-${item.id}-${id}`}
            key={item.id}
            onClick={() => setActive(item)}
            className="p-4 flex flex-col hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-xl cursor-pointer border transition-shadow hover:shadow-md bg-white"
          >
            <div className="flex gap-4 flex-col w-full">
              {item.imageUrl && (
                <motion.div layoutId={`image-${item.id}-${id}`}>
                  <img
                    width={300}
                    height={200}
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-48 w-full rounded-lg object-cover object-center"
                    loading="lazy"
                  />
                </motion.div>
              )}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-start gap-2">
                  <motion.h3
                    layoutId={`title-${item.id}-${id}`}
                    className="font-semibold text-neutral-800 dark:text-neutral-200 text-base leading-tight flex-1"
                  >
                    {item.name}
                  </motion.h3>
                  <span className="font-bold text-green-600 whitespace-nowrap text-sm">
                    {Number(item.price).toFixed(2)} ETB
                  </span>
                </div>
                {item.description && (
                  <motion.p
                    layoutId={`description-${item.id}-${id}`}
                    className="text-neutral-600 dark:text-neutral-400 text-sm line-clamp-2"
                  >
                    {item.description}
                  </motion.p>
                )}
                {!item.isAvailable && (
                  <span className="text-xs text-red-500 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

export const CloseIcon = () => {
  return (
    <motion.svg
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
        transition: {
          duration: 0.05,
        },
      }}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-black"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </motion.svg>
  );
};
