// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCATION_POLL_MS, watchLocation } from './location-watch.util';

const win = window as unknown as { navigation?: EventTarget };

beforeEach(() => {
  vi.useFakeTimers();
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost:5180/a',
  );
});

afterEach(() => {
  win.navigation = undefined;
  vi.useRealTimers();
});

describe('without the Navigation API', () => {
  it('notices an address change made by history.pushState within a poll', () => {
    const onChange = vi.fn();
    const stop = watchLocation(onChange);
    history.pushState({}, '', '/b');
    expect(onChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(LOCATION_POLL_MS);
    expect(onChange).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(LOCATION_POLL_MS * 3);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });

  it('stops polling on destroy', () => {
    const onChange = vi.fn();
    const stop = watchLocation(onChange);
    stop();
    history.pushState({}, '', '/c');
    vi.advanceTimersByTime(LOCATION_POLL_MS * 3);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('with the Navigation API', () => {
  it('follows currententrychange and does not poll', () => {
    const navigation = new EventTarget();
    win.navigation = navigation;
    const onChange = vi.fn();
    const stop = watchLocation(onChange);
    expect(vi.getTimerCount()).toBe(0);
    history.pushState({}, '', '/b');
    navigation.dispatchEvent(new Event('currententrychange'));
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    navigation.dispatchEvent(new Event('currententrychange'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('both variants', () => {
  it('listens to popstate and hashchange until destroyed', () => {
    const onChange = vi.fn();
    const stop = watchLocation(onChange);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(onChange).toHaveBeenCalledTimes(2);
    stop();
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('leaves the history methods of the page untouched', () => {
    const { pushState, replaceState } = history;
    const stop = watchLocation(() => {});
    expect(history.pushState).toBe(pushState);
    expect(history.replaceState).toBe(replaceState);
    stop();
    expect(history.pushState).toBe(pushState);
    expect(history.replaceState).toBe(replaceState);
  });
});
