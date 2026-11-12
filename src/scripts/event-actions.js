/** Status van de speler, bijvoorbeeld wat bezitten ze en welke schulden hebben ze.
* Staat op 1 plek, zodat later per leerling gekoppeld kan worden.
* Dit is voor nu een tijdelijke oplossing, misschien moet dit later anders.
*/
const playerState = {
    items: [],
    debts: []
};


function addItem(name) {
    if (!playerState.items.includes(name)) {
        playerState.items.push(name);
    }
}

function removeItem(name) {
    playerState.items = playerState.items.filter(item => item !== name);
}

// Acties die een keuze aanroepen uit de json met 'action' en 'args'
const eventActions = {
    sellToy(name, price) {
        removeItem(name);
        addPoints(price);
    },

    giveAwayToy(name) {
        removeItem(name);
    },

    keepToy(name) {
        addItem(name);
    },

    takeLoan(lender, amount) {
        playerState.debts.push({ lender, amount });
        addPoints(amount);
    }
};

/**
 * @param {EventChoice} choice 
 */
function runAction(choice) {
    if (!choice.action) return;

    const action = eventActions[choice.action];

    if (!action) {
        console.warn("Onbekende actie: " + choice.action);
        return;
    }
    action(...(choice.args ?? []));
}