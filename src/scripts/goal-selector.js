const goalsElement = document.getElementById("goals");
const confirmButton = document.getElementById("confirm");
const selectedGoalsOutput = document.getElementById("selected-goals");
const confirmedGoalsOutput = document.getElementById("confirmed-goals");
const goalDialog = document.getElementById("goal-dialog");
const goalsById = new Map();
const goalBoxes = new Map();
const selectedGoalIds = new Set();
const MAX_SELECTED_GOALS = 3;

/** @typedef {{id: string | number, name: string, price: string | number}} Goal */

/** @param {Goal} goal
 * @returns {boolean} Whether the goal was added.
 */
function addGoal(goal)
{
    if (goal === null || typeof goal !== "object")
    {
        console.error(`Cannot add goal: expected an object, received ${goal} (${typeof goal}).`);
        return false;
    }

    const missingFields = ["id", "name", "price"].filter(field => goal[field] === undefined);
    if (missingFields.length)
    {
        console.error(`Cannot add goal: missing ${missingFields.join(", ")}.`);
        return false;
    }

    const id = String(goal.id);
    if (goalsById.has(id))
    {
        console.error(`Cannot add goal: ID "${id}" already exists.`);
        return false;
    }

    const box = document.createElement("button");
    box.type = "button";
    box.className = "goal-box";
    box.setAttribute("aria-pressed", "false");

    const name = document.createElement("span");
    name.textContent = goal.name;

    const price = document.createElement("span");
    price.textContent = goal.price;

    box.append(name, price);
    box.addEventListener("click", () =>
    {
        if (selectedGoalIds.has(id))
        {
            selectedGoalIds.delete(id);
            box.setAttribute("aria-pressed", "false");
        }
        else if (selectedGoalIds.size < MAX_SELECTED_GOALS)
        {
            selectedGoalIds.add(id);
            box.setAttribute("aria-pressed", "true");
        }
        else
        {
            console.error(`Cannot select goal "${id}": ${selectedGoalIds.size} already selected; maximum is ${MAX_SELECTED_GOALS}.`);
            return;
        }
        updateSelectedGoalsOutput();
    });

    goalsElement.append(box);
    goalsById.set(id, goal);
    goalBoxes.set(id, box);
    return true;
}

/** @returns {Goal[]} */
function getSelectedGoals()
{
    return Array.from(selectedGoalIds, id => goalsById.get(id));
}

/** @param {(string | number)[]} goalIds
 * @returns {boolean} Whether the selection was updated.
 */
function setGoalsSelection(goalIds)
{
    if (!Array.isArray(goalIds))
    {
        console.error(`Cannot set goal selection: expected an array, received ${goalIds} (${typeof goalIds}).`);
        return false;
    }

    const newSelectedIds = new Set(goalIds.map(id => String(id)));
    if (newSelectedIds.size > MAX_SELECTED_GOALS)
    {
        console.error(`Cannot set goal selection: received ${newSelectedIds.size} unique IDs; maximum is ${MAX_SELECTED_GOALS}.`);
        return false;
    }

    for (const id of newSelectedIds)
    {
        if (!goalsById.has(id))
        {
            console.error(`Cannot set goal selection: no goal exists with ID "${id}".`);
            return false;
        }
    }

    selectedGoalIds.clear();
    for (const id of newSelectedIds)
    {
        selectedGoalIds.add(id);
    }

    for (const [id, box] of goalBoxes)
    {
        box.setAttribute("aria-pressed", String(selectedGoalIds.has(id)));
    }

    updateSelectedGoalsOutput();
    return true;
}

/** @returns {Goal[]} */
function getGoals()
{
    return Array.from(goalsById.values());
}

/** @param {string | number} id
 * @returns {boolean} Whether the goal was removed.
 */
function removeGoal(id)
{
    const goalId = String(id);
    if (!goalsById.has(goalId))
    {
        console.error(`Cannot remove goal: no goal exists with ID "${goalId}".`);
        return false;
    }

    goalBoxes.get(goalId).remove();
    goalBoxes.delete(goalId);
    goalsById.delete(goalId);
    selectedGoalIds.delete(goalId);
    updateSelectedGoalsOutput();
    return true;
}

function updateSelectedGoalsOutput()
{
    const selectedGoals = getSelectedGoals();
    if (selectedGoals.length)
    {
        selectedGoalsOutput.textContent = `${JSON.stringify(selectedGoals, null, 2)}\n${selectedGoals.length}/${MAX_SELECTED_GOALS} selected`;
    }
    else
    {
        selectedGoalsOutput.textContent = `No goals selected.\n0/${MAX_SELECTED_GOALS} selected`;
    }
}

function addSampleGoals()
{
    for (let index = 1; index < 20; index++)
    {
        addGoal({ id: "sample-" + index, name: "Example goal " + index, price: "€" + index * 10 });
    }
    setGoalsSelection(["sample-4", "sample-9", "sample-16"]);
}

window.goalSelector =
{
    addGoal,
    removeGoal,
    getGoals,
    getSelectedGoals,
    setGoalsSelection,
    confirmedGoals: [],
    maxSelectedGoals: MAX_SELECTED_GOALS
};

document.getElementById("open-goals")?.addEventListener("click", () => goalDialog.showModal());
document.getElementById("close-goals")?.addEventListener("click", () => goalDialog.close());

confirmButton.addEventListener("click", () =>
{
    window.goalSelector.confirmedGoals = getSelectedGoals();
    if (window.goalSelector.confirmedGoals.length)
    {
        confirmedGoalsOutput.textContent = JSON.stringify(window.goalSelector.confirmedGoals, null, 2);
    }
    else
    {
        confirmedGoalsOutput.textContent = "No goals confirmed.";
    }
    goalDialog?.close();
});

addSampleGoals();
updateSelectedGoalsOutput();
