declare module '*.mjs' {
  export const renderRig: (opts: Record<string, unknown>) => {svg: string; attachments: Record<string, [number, number]>};
  export const gait: (f: number, run?: boolean) => {pose: Record<string, unknown>};
}
