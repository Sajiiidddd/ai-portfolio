'use client';

import { useState } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
// Comes with Next.js, which pins it. A second copy would not share this registry.
import { StyleRegistry, createStyleRegistry } from 'styled-jsx';

// The App Router does not put <style jsx> rules in the server HTML on its own.
// Without this, pages paint unstyled until JavaScript has loaded.
export default function StyledJsxRegistry({ children }: { children: React.ReactNode }) {
  const [registry] = useState(() => createStyleRegistry());

  useServerInsertedHTML(() => {
    const styles = registry.styles();
    registry.flush();
    return <>{styles}</>;
  });

  return <StyleRegistry registry={registry}>{children}</StyleRegistry>;
}
