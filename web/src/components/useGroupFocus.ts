import { useImperativeHandle, useRef, type Ref } from 'react';

// What a field group offers the error summary link: move focus to its first control
export interface GroupHandle {
  focus: () => void;
}

// The group's root element ref, and the handle that focuses the first enabled input inside it.
export function useGroupFocus(ref: Ref<GroupHandle> | undefined) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => root.current?.querySelector<HTMLInputElement>('input:not([disabled])')?.focus(),
  }));
  return root;
}
