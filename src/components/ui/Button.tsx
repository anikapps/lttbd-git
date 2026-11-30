'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'sos' | 'danger' | 'light' | 'outline-light';
export type ButtonSize = 'md' | 'lg';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  children: ReactNode;
}

function classes({ variant = 'primary', size = 'md', block, className }: Omit<CommonProps, 'children'>) {
  return ['ltt-btn', `ltt-btn-${variant}`, size === 'lg' ? 'ltt-btn-lg' : '', block ? 'ltt-btn-block' : '', className || '']
    .filter(Boolean)
    .join(' ');
}

/**
 * Single source of truth for button hierarchy:
 * primary (gradient action) · secondary (surface) · ghost (subtle) ·
 * sos (the ONE emergency trigger per screen) · danger (isolated destructive).
 */
export function Button({
  variant,
  size,
  block,
  className,
  children,
  type = 'button',
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes({ variant, size, block, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  block,
  className,
  children,
  ...rest
}: CommonProps & { href: string; 'aria-label'?: string }) {
  return (
    <Link href={href} className={classes({ variant, size, block, className })} {...rest}>
      {children}
    </Link>
  );
}
