// Type-safe way to find elements on the page.

// Finds an element by id AND checks it is the right kind of element.
// Example: getEl("searchInput", HTMLInputElement) gives a real HTMLInputElement.
export function getEl<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);

  if (element === null) {
    throw new Error(`Element with id "${id}" was not found`);
  }
  if (!(element instanceof type)) {
    throw new Error(`Element "${id}" is not a ${type.name}`);
  }
  return element;
}
