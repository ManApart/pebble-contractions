const STARTS_KEY = "contractionStarts";
const DURATIONS_KEY = "contractionDurations";

export default class Contractions {
    constructor() {
        this.starts = JSON.parse(localStorage.getItem(STARTS_KEY) || "[]");
        this.durations = JSON.parse(localStorage.getItem(DURATIONS_KEY) || "[]");
    }

    get running() {
        return this.starts.length > this.durations.length;
    }

    get lastEnd() {
        const index = this.durations.length - 1;
        return index < 0 ? null : this.starts[index] + this.durations[index];
    }

    get nextEstimate() {
        if (this.durations.length < 2) return null;
        // Average the latest five end-to-start gaps
        const first = Math.max(1, this.durations.length - 5);
        let total = 0;
        for (let index = first; index < this.durations.length; index++) {
            const previousEnd = this.starts[index - 1] + this.durations[index - 1];
            total += this.starts[index] - previousEnd;
        }
        return this.lastEnd + total / (this.durations.length - first);
    }

    delete(index) {
        if (index < 0 || index >= this.durations.length) return;
        removeAt(this.starts, index);
        removeAt(this.durations, index);
        try {
            localStorage.setItem(DURATIONS_KEY, JSON.stringify(this.durations));
            localStorage.setItem(STARTS_KEY, JSON.stringify(this.starts));
        } catch (error) {
            console.log("Could not save contraction deletion: " + error);
        }
    }

    toggle(now) {
        const running = this.running;
        const values = running ? this.durations : this.starts;
        const value = running
            ? Math.max(0, now - this.starts[this.starts.length - 1])
            : now;

        values.push(value);
        try {
            // Each action updates just one array: starting and stopping are
            // independently persisted, with no separate active-state key.
            localStorage.setItem(running ? DURATIONS_KEY : STARTS_KEY, JSON.stringify(values));
        } catch (error) {
            values.pop();
        }
    }
}

// Shift in place rather than allocating copies or splice result arrays.
function removeAt(values, index) {
    for (let position = index; position < values.length - 1; position++) {
        values[position] = values[position + 1];
    }
    values.pop();
}
