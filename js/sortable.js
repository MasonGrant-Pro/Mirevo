// Minimal drag-to-reorder for a list of elements with data-id attributes.
// onReorder receives the ids in their new order.
export function makeSortable(container, itemSelector, onReorder) {
  let dragged = null;

  container.addEventListener('dragstart', (e) => {
    dragged = e.target.closest(itemSelector);
    if (!dragged) return;
    dragged.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragged.dataset.id);
  });

  container.addEventListener('dragover', (e) => {
    if (!dragged) return;
    e.preventDefault();
    const over = e.target.closest(itemSelector);
    if (!over || over === dragged) return;
    const rect = over.getBoundingClientRect();
    const cs = getComputedStyle(container);
    const horizontal = cs.display.includes('flex') && cs.flexDirection.startsWith('row');
    const after = horizontal ? e.clientX > rect.left + rect.width / 2 : e.clientY > rect.top + rect.height / 2;
    if (after) over.after(dragged);
    else over.before(dragged);
  });

  container.addEventListener('drop', (e) => e.preventDefault());

  container.addEventListener('dragend', () => {
    if (!dragged) return;
    dragged.classList.remove('dragging');
    dragged = null;
    onReorder([...container.querySelectorAll(itemSelector)].map((el) => el.dataset.id));
  });
}
