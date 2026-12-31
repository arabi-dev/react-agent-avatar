import { createRoot, extend, type RootState, useThree } from '@react-three/fiber';
import { Component, type ReactNode, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { AvatarModel, type AvatarModelProps, type AvatarView } from './AvatarModel';
import { Framing } from './framing';
import { AvatarLights } from './look';

// Still avatars are drawn once and shown as a picture, so a page can hold any
// number of them. One hidden canvas draws them all, one after the other: it
// takes a single WebGL context, and its shaders are compiled only once. The last
// avatar stays mounted in it, because one that goes away takes them along.

export interface Shot {
  model: Omit<AvatarModelProps, 'animated'>;
  view: AvatarView;
  /** Size of the picture in CSS pixels. */
  width: number;
  height: number;
}

interface Job {
  key: string;
  shot: Shot;
  tries: number;
  /** Called with the picture, or with nothing when it cannot be drawn. */
  done: (url?: string) => void;
}

const pictures = new Map<string, string>();
const MAX_PICTURES = 300;
const MAX_TRIES = 5;
/** Wait before trying again after the browser took the WebGL context away, in ms. */
const RETRY = 300;
/** The canvas is let go when there has been nothing to draw for this long, in ms. */
const IDLE = 30_000;

const waiting: Job[] = [];
let current: Job | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let root: ReturnType<typeof createRoot> | undefined;
let context: WebGLRenderingContext | WebGL2RenderingContext | undefined;

/**
 * Queue a picture of an avatar. `key` stands for everything in `shot`; the same
 * key gives the same picture. Returns a function that takes it off the queue.
 */
export function takePicture(key: string, shot: Shot, done: Job['done']): () => void {
  const known = pictures.get(key);
  if (known) {
    done(known);
    return () => {};
  }
  const job: Job = { key, shot, tries: 0, done };
  waiting.push(job);
  if (!current) later(next);
  return () => {
    const i = waiting.indexOf(job);
    if (i >= 0) waiting.splice(i, 1);
    // One that is being drawn is still kept for whoever asks next.
    job.done = () => {};
  };
}

/** The one thing to do next. Each picture gets a task of its own, so the page can paint and react in between. */
function later(step: () => void, ms = 0): void {
  clearTimeout(timer);
  timer = setTimeout(step, ms);
}

function next(): void {
  current = waiting.shift();
  if (!current) {
    if (root) later(close, IDLE);
    return;
  }
  const { key, shot } = current;
  const known = pictures.get(key);
  if (known) {
    finish(known);
    return;
  }
  if (context?.isContextLost()) close();
  try {
    if (!root) {
      extend(THREE as unknown as Parameters<typeof extend>[0]);
      root = createRoot(document.createElement('canvas'));
    }
    // Only the game look has a light that casts shadows, so they cost the other looks nothing.
    root.configure({
      flat: true,
      shadows: 'percentage',
      frameloop: 'never',
      dpr: Math.min(2, Math.max(1, window.devicePixelRatio || 1)),
      gl: { alpha: true, antialias: true },
      size: { width: shot.width, height: shot.height, top: 0, left: 0 },
    }).catch(() => {});
    root.render(
      <Guard onError={fail}>
        <Framing view={shot.view} look={shot.model.look} />
        <AvatarLights look={shot.model.look} />
        <AvatarModel {...shot.model} view={shot.view} animated={false} />
        <Shutter job={current} />
      </Guard>,
    );
  } catch {
    // No WebGL in this browser.
    fail();
  }
}

function finish(url?: string): void {
  const job = current;
  current = undefined;
  later(next);
  job?.done(url);
}

/** Give up on this picture and start the next one on a fresh canvas. */
function fail(): void {
  later(() => {
    close();
    finish();
  });
}

function close(): void {
  root?.unmount();
  root = undefined;
  context = undefined;
}

/** Draws the scene and reads the picture in the same task, before the browser clears the canvas. */
function expose(job: Job, state: RootState): void {
  if (job !== current) return;
  context = state.gl.getContext();
  if (!context.isContextLost()) {
    state.advance(0, false);
    const url = state.gl.domElement.toDataURL('image/png');
    if (!context.isContextLost()) {
      if (pictures.size >= MAX_PICTURES) pictures.clear();
      pictures.set(job.key, url);
      finish(url);
      return;
    }
  }
  // Too many contexts on the page, or a busy GPU: try again shortly.
  if (++job.tries >= MAX_TRIES) {
    fail();
    return;
  }
  waiting.unshift(job);
  later(() => {
    close();
    next();
  }, RETRY);
}

/** Takes the picture once everything before it in the scene is in place. */
function Shutter({ job }: { job: Job }) {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    queueMicrotask(() => expose(job, get()));
  }, [job, get]);
  return null;
}

/** An avatar that cannot be drawn must not hold up the ones behind it. */
class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
