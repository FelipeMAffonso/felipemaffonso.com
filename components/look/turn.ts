/** A change that the browser draws between two pictures of the page: from day to night, from one theme to another. Every change starts here.
    When a visitor leaves the tab in the middle, or presses again, the browser gives the movement up and `ready` fails, while the page itself has
    changed as it should. Nobody had taken that failure in five themes, so it became an error of the page (seen in Brutalism and in Grain).
    An error in the change itself still shows, because `updateCallbackDone` is left alone. */
export function turn(change: () => void | Promise<unknown>) {
  const going = document.startViewTransition(change as () => void);
  going.ready.catch(() => {});
  going.finished.catch(() => {});
  return going;
}
