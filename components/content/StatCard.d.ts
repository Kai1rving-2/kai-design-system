import type * as React from 'react';
export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  /** Emphasize a metric. Defaults to true for numbers and plain decimal strings. */
  numeric?: boolean;
  sub?: string;
  delta?: string;
}

export function StatCard(props: StatCardProps): React.ReactNode;
