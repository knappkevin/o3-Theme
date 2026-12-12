function setRemoveValue(button) {

    const inputField = button.previousElementSibling;

    if (inputField && inputField.tagName === 'INPUT' && inputField.type === 'hidden') {
        inputField.value = "1";
    }
}

function submitRemove(button) {
    setRemoveValue(button);

    const form = button.form || button.closest('form');

    if (!form) {
        return;
    }

    // The basket backend only processes removal when the removeBtn parameter is
    // present (see BasketComponent::_getItems). A type="button" never contributes
    // its own name, so send the marker explicitly for this deliberate removal.
    const marker = document.createElement('input');
    marker.type = 'hidden';
    marker.name = 'removeBtn';
    marker.value = '1';
    marker.setAttribute('data-js', 'remove-from-basket-marker');
    form.appendChild(marker);

    form.submit();
}

// Submission state must not survive a restored document: a bfcache/Back restore
// would otherwise keep removeBtn plus remove=1 and turn the next quantity update
// into a removal. Reset both on every pageshow (a no-op on a clean load).
function resetRemovalState() {
    document.querySelectorAll("[data-js='remove-from-basket-marker']").forEach(marker => marker.remove());

    document.querySelectorAll("input[name$='[remove]']").forEach(input => {
        input.value = "0";
    });
}

window.addEventListener('pageshow', resetRemovalState);

document.querySelectorAll("[data-js='remove-from-basket']").forEach(button => {
    button.addEventListener("click", function(event) {
        // Removal is only allowed through an explicit click on this row's trash
        // button, never through implicit form submission (Enter in a quantity field).
        event.preventDefault();
        submitRemove(button);
    });
});
