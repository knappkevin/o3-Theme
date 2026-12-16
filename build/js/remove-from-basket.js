function getRemoveField(button) {

    const inputField = button.previousElementSibling;

    if (inputField && inputField.tagName === 'INPUT' && inputField.type === 'hidden') {
        return inputField;
    }

    return null;
}

function submitRemove(button) {
    const form = button.form;
    const removeField = getRemoveField(button);

    if (!form || !removeField) {
        return;
    }

    // A quantity update still waiting for its debounce would replace this
    // submission and keep the article; the removal wins.
    if (typeof window.cancelTobasketSubmit === 'function') {
        window.cancelTobasketSubmit();
    }

    // The basket backend only processes removals when removeBtn is sent (see
    // BasketComponent::_getItems()); a type="button" never sends its own name.
    const marker = document.createElement('input');
    marker.type = 'hidden';
    marker.name = 'removeBtn';
    marker.value = '1';

    removeField.value = '1';
    form.appendChild(marker);
    form.submit();

    // form.submit() has already captured the form data. Undo the removal state
    // right away, so a stopped or restored page cannot send it again with a
    // later quantity update.
    marker.remove();
    removeField.value = '0';
}

document.querySelectorAll("[data-js='remove-from-basket']").forEach(button => {
    button.addEventListener("click", function(event) {
        // Removal is only allowed through an explicit click on this row's trash
        // button, never through implicit form submission (Enter in a quantity field).
        event.preventDefault();
        submitRemove(button);
    });
});
