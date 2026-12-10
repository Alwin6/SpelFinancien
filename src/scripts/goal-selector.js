const goalsElement = document.getElementById("goals");
const confirmButton = document.getElementById("confirm");
const goalDialog = document.getElementById("goal-dialog");
const buyGoalsDialog = document.getElementById("buy-goals-dialog");
const buyGoalsList = document.getElementById("buy-goals-list");
const buyGoalsStatus = document.getElementById("buy-goals-status");
const selectionStatus = document.getElementById("selection-status");
const goalsById = new Map();
const goalBoxes = new Map();
const purchasedLabels = new Map();
const selectedGoalIds = new Set();
const purchasedGoalIds = new Set();
const MAX_SELECTED_GOALS = 3;
let pendingGoalId = null;
let selectionSavePending = false;

/** @typedef {{id: string | number, name: string, price: number, points: number}} Goal */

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

    const missingFields = ["id", "name", "price", "points"].filter(field => goal[field] === undefined);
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
    price.textContent = `€${goal.price}`;

    const points = document.createElement("span");
    points.textContent = `${goal.points} points`;

    const purchasedLabel = document.createElement("span");
    purchasedLabel.textContent = "Bought";
    const isPurchased = purchasedGoalIds.has(id);
    purchasedLabel.hidden = !isPurchased;
    box.classList.toggle("goal-box-purchased", isPurchased);
    box.append(name, price, points, purchasedLabel);
    purchasedLabels.set(id, purchasedLabel);
    if (isPurchased)
    {
        selectedGoalIds.add(id);
        box.disabled = true;
        box.setAttribute("aria-pressed", "true");
    }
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
            return;
        }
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
    if (newSelectedIds.size > MAX_SELECTED_GOALS
        && Array.from(newSelectedIds).some(id => !purchasedGoalIds.has(id)))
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
    if (Array.from(purchasedGoalIds).some(id => !newSelectedIds.has(id)))
    {
        console.error("Cannot change goal selection: purchased goals must remain selected.");
        return false;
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

    return true;
}

/** @returns {Goal[]} */
function getGoals()
{
    return Array.from(goalsById.values());
}

/** @param {Goal[]} goals
 * @returns {boolean} Whether the server-provided catalog was loaded.
 */
function setGoals(goals)
{
    goalsElement.replaceChildren();
    goalsById.clear();
    goalBoxes.clear();
    purchasedLabels.clear();
    selectedGoalIds.clear();
    window.goalSelector.confirmedGoals = [];

    for (const goal of goals)
    {
        if (!addGoal(goal))
        {
            return false;
        }
    }
    return true;
}

/** @param {(string | number)[]} goalIds */
function setPurchasedGoals(goalIds)
{
    purchasedGoalIds.clear();
    for (const id of goalIds)
    {
        purchasedGoalIds.add(String(id));
    }
    for (const [id, box] of goalBoxes)
    {
        const isPurchased = purchasedGoalIds.has(id);
        box.disabled = isPurchased;
        box.classList.toggle("goal-box-purchased", isPurchased);
        box.setAttribute("aria-pressed", String(isPurchased || selectedGoalIds.has(id)));
        purchasedLabels.get(id).hidden = !isPurchased;
        if (isPurchased)
        {
            selectedGoalIds.add(id);
        }
    }
}

function renderBuyGoals()
{
    buyGoalsList.replaceChildren();
    const confirmedGoals = window.goalSelector.confirmedGoals;
    if (confirmedGoals.length === 0)
    {
        buyGoalsStatus.textContent = "Choose and confirm goals before buying them.";
        return;
    }

    for (const goal of confirmedGoals)
    {
        const id = String(goal.id);
        const item = document.createElement("div");
        item.className = "buy-goal-item";

        const details = document.createElement("div");
        details.className = "buy-goal-details";
        const name = document.createElement("strong");
        name.textContent = goal.name;
        const reward = document.createElement("span");
        reward.textContent = `€${goal.price} · ${goal.points} points`;
        details.append(name, reward);

        const buyButton = document.createElement("button");
        buyButton.type = "button";
        buyButton.className = "big-btn btn-yes";
        buyButton.textContent = purchasedGoalIds.has(id) ? "Bought" : "Buy";
        buyButton.disabled = purchasedGoalIds.has(id) || pendingGoalId !== null;
        buyButton.addEventListener("click", () => buyGoal(goal));

        item.append(details, buyButton);
        buyGoalsList.append(item);
    }
}

async function buyGoal(goal)
{
    const id = String(goal.id);
    pendingGoalId = id;
    buyGoalsStatus.textContent = `Buying ${goal.name}...`;
    renderBuyGoals();
    try
    {
        const session = await window.classroomSessionReady;
        if (!session)
        {
            throw new Error("You are not connected to the game.");
        }
        session.send("student:buy-goals", { goalIds: [id] });
    }
    catch (error)
    {
        pendingGoalId = null;
        buyGoalsStatus.textContent = `Could not buy goal: ${error.message}`;
        renderBuyGoals();
    }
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
    if (purchasedGoalIds.has(goalId))
    {
        console.error(`Cannot remove goal: goal "${goalId}" has already been bought.`);
        return false;
    }

    goalBoxes.get(goalId).remove();
    goalBoxes.delete(goalId);
    goalsById.delete(goalId);
    selectedGoalIds.delete(goalId);
    return true;
}

window.goalSelector =
{
    addGoal,
    removeGoal,
    getGoals,
    setGoals,
    getSelectedGoals,
    setGoalsSelection,
    setPurchasedGoals,
    confirmedGoals: [],
    maxSelectedGoals: MAX_SELECTED_GOALS
};

document.getElementById("open-goals")?.addEventListener("click", () =>
{
    selectionStatus.textContent = "";
    for (const [id, box] of goalBoxes)
    {
        box.setAttribute("aria-pressed", String(selectedGoalIds.has(id)));
    }
    goalDialog.showModal();
});
document.getElementById("open-buy-goals")?.addEventListener("click", () =>
{
    renderBuyGoals();
    buyGoalsDialog.showModal();
});
document.getElementById("close-goals")?.addEventListener("click", () => goalDialog.close());
document.getElementById("close-buy-goals")?.addEventListener("click", () => buyGoalsDialog.close());

confirmButton.addEventListener("click", async () =>
{
    if (selectionSavePending)
    {
        return;
    }

    const selectedGoals = getSelectedGoals();
    try
    {
        const session = await window.classroomSessionReady;
        if (!session)
        {
            throw new Error("You are not connected to the game.");
        }
        selectionSavePending = true;
        confirmButton.disabled = true;
        window.goalSelector.confirmedGoals = selectedGoals;
        selectionStatus.textContent = "Saving your selected goals...";
        session.send("student:set-selected-goals", {
            goalIds: selectedGoals.map(goal => String(goal.id))
        });
        goalDialog?.close();
    }
    catch (error)
    {
        selectionStatus.textContent = `Could not save your selected goals: ${error.message}`;
    }
});

window.addEventListener("classroom-message", event =>
{
    const message = event.detail;
    if (message.type === "goal:selection")
    {
        const updated = setGoalsSelection(message.payload.goalIds);
        if (updated)
        {
            window.goalSelector.confirmedGoals = getSelectedGoals();
            if (message.payload.saved)
            {
                selectionStatus.textContent = "Your selected goals have been saved.";
            }
        }
        selectionSavePending = false;
        confirmButton.disabled = false;
    }
    else if (message.type === "server:error" && selectionSavePending)
    {
        selectionSavePending = false;
        confirmButton.disabled = false;
        selectionStatus.textContent = message.payload.reason;
    }
    else if (message.type === "goal:purchase-result")
    {
        pendingGoalId = null;
        setPurchasedGoals(message.payload.purchasedGoals);
        renderBuyGoals();
        buyGoalsStatus.textContent = `Purchase complete. You now have ${message.payload.points} points.`;
    }
    else if (message.type === "server:error" && pendingGoalId !== null)
    {
        pendingGoalId = null;
        buyGoalsStatus.textContent = message.payload.reason;
        renderBuyGoals();
    }
});

