/**  Seizoen van spel: lente, zomer, herfst of winter
 * Misschien dit later veranderen
*/
let currentSeason = "lente"

// Voorwaarden die een event in de json kan gebruiken met 'condition'
const eventConditions = {
    isSeason(...seasons) {
        return seasons.includes(currentSeason);
    }
};

/** Controleert of een event op dit moment uitgevoerd kan worden
 * @param {GameEvent} event 
 * @returns {boolean}
 */
function isEventAvailable(event) {
    if (!event.condition) return true;

    const condition = eventConditions[event.condition.name];

    if (!condition) {
        console.warn("Onbekende conditie: " + event.condition.name);
        return false;
    }

    return condition(...(event.condition.args ?? []));
}

window.isEventAvailable = isEventAvailable;