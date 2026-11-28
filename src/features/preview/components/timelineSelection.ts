export type TimelineSelection =
  | { kind: 'segment'; id: string }
  | { kind: 'keyframe'; id: string };
