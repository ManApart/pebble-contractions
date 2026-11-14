import WakeUp from "pebble/wakeup";
import Vibes from "pebble/vibes";

const STARTS_KEY = "contractionStarts";
const DURATIONS_KEY = "contractionDurations";
const WAKEUP_KEY = "contractionWakeupId";

export default class Contractions {
    constructor() {
        this.starts = JSON.parse(localStorage.getItem(STARTS_KEY) || "[]");
        this.durations = JSON.parse(localStorage.getItem(DURATIONS_KEY) || "[]");
        watch.addEventListener("wakeup", wake => this.onWakeup(wake));
        if (watch.wake) this.onWakeup(watch.wake);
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
        const last = this.durations.length - 1;
        const cutoff = this.starts[last] - 60 * 60;
        let first = Math.max(0, this.durations.length - 5);
        while (first < last && this.starts[first] < cutoff) first++;
        if (first === last) return null;

        let total = 0;
        for (let index = first + 1; index <= last; index++) {
            const previousEnd = this.starts[index - 1] + this.durations[index - 1];
            total += this.starts[index] - previousEnd;
        }
        return this.lastEnd + total / (last - first);
    }

    add(start, duration) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let index = 0;
        while (index < this.durations.length && this.starts[index] < start) index++;
        if (this.starts[index] === start) return;
        insertAt(this.starts, index, start);
        insertAt(this.durations, index, duration);
        try {
            localStorage.setItem(DURATIONS_KEY, JSON.stringify(this.durations));
            localStorage.setItem(STARTS_KEY, JSON.stringify(this.starts));
        } catch (error) {
            removeAt(this.starts, index);
            removeAt(this.durations, index);
            return;
        }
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

    deleteAll() {
        this.starts.length = 0;
        this.durations.length = 0;
        localStorage.setItem(STARTS_KEY, "[]");
        localStorage.setItem(DURATIONS_KEY, "[]");
        this.cancelWakeup();
    }

    cancelWakeup() {
        const stored = localStorage.getItem(WAKEUP_KEY);
        if (stored === null) return;
        WakeUp.cancel(Number(stored));
        localStorage.removeItem(WAKEUP_KEY);
    }

    scheduleWakeup() {
        this.cancelWakeup();
        const estimate = this.nextEstimate;
        if (estimate === null) return;
        const time = Math.ceil(estimate) * 1000;
        if (time <= Date.now()) return;
        const id = WakeUp.schedule(time, 0, false);
        if (id < 0) {
            console.log("Could not schedule contraction wakeup: " + id);
            return;
        }
        try {
            localStorage.setItem(WAKEUP_KEY, String(id));
        } catch (error) {
            WakeUp.cancel(id);
            throw error;
        }
    }

    onWakeup(wake) {
        const stored = localStorage.getItem(WAKEUP_KEY);
        if (stored === null || Number(stored) !== wake.id) return;
        this.cancelWakeup();
        if (!this.running) Vibes.shortPulse();
    }

    toggle(now) {
        const running = this.running;
        const values = running ? this.durations : this.starts;
        const value = running
            ? Math.max(0, now - this.starts[this.starts.length - 1])
            : now;

        values.push(value);
        try {
            // Each action updates just one array: starting and stopping are independently persisted
            localStorage.setItem(running ? DURATIONS_KEY : STARTS_KEY, JSON.stringify(values));
        } catch (error) {
            values.pop();
            return;
        }
        try {
            if (running) {
                this.scheduleWakeup();
            } else {
                this.cancelWakeup();
            }
        } catch (error) {
            console.log("Could not update contraction wakeup: " + error);
        }
    }
}

function removeAt(values, index) {
    for (let position = index; position < values.length - 1; position++) {
        values[position] = values[position + 1];
    }
    values.pop();
}

function insertAt(values, index, value) {
    values.push(value);
    for (let position = values.length - 1; position > index; position--) {
        values[position] = values[position - 1];
    }
    values[index] = value;
}
