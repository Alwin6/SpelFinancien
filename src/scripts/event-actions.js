const eventActions = {
    sellToy(name, price) {
        // Speelgoed uit bezit halen en punten aanpassen?
    }
};

function runAction(choice) {
    if (!choice.action) return;

    const action = eventActions[choice.action];

    if (!action) {
        return;
    }
}

action((choice.args ?? []));
