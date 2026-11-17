/** Status van de speler, bijvoorbeeld wat bezitten ze en welke schulden hebben ze.
* Staat op 1 plek, zodat later per leerling gekoppeld kan worden.
* Dit is voor nu een tijdelijke oplossing, misschien moet dit later anders.
*/
const playerState = {
    items: [],
    debts: []
};


function addItem(name, state = playerState) {
    if (!state.items.includes(name)) {
        state.items.push(name);
    }
}

function removeItem(name, state = playerState) {
    state.items = state.items.filter(item => item !== name);
}

// Acties die een keuze aanroepen uit de json met 'action' en 'args'
const eventActions = {
    sellToy(state, name, price) {
        removeItem(name, state);
        return price;
    },

    giveAwayToy(state, name) {
        removeItem(name, state);
        return 0;
    },

    keepToy(state, name) {
        addItem(name, state);
        return 0;
    },

    takeLoan(state, lender, amount) {
        state.debts.push({ lender, amount });
        return amount;
    }
};

/**
 * Applies an action to a supplied participant state and returns its balance change.
 * @param {EventChoice} choice
 * @param {{items: string[], debts: {lender: string, amount: number}[]}} state
 * @returns {number}
 */
function applyEventAction(choice, state) {
    if (!choice.action) return 0;

    const action = eventActions[choice.action];
    if (!action) {
        throw new Error("Onbekende actie: " + choice.action);
    }

    return action(state, ...(choice.args ?? [])) ?? 0;
}

function runAction(choice) {
    try {
        addPoints(applyEventAction(choice, playerState));
    } catch (error) {
        console.warn(error.message);
    }
}

window.applyEventAction = applyEventAction;