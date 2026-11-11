import {} from "piu/MC";

export default function createAddScreen(history, pad) {
    const opened = new Date();
    const values = [opened.getHours() % 12 || 12, opened.getMinutes(), opened.getHours() < 12 ? 0 : 1, 1, 0];
    let selected = 0;
    const inset = screen.round ? 48 : 12;
    const captionStyle = new Style({font: "bold 14px Gothic", color: "silver", horizontal: "center"});
    const titleStyle = new Style({font: "bold 18px Gothic", color: "white", horizontal: "center"});
    const fieldStyle = new Style({font: "bold 24px Gothic", color: ["white", "black"], horizontal: "center"});
    const fieldSkin = new Skin({fill: ["black", "white"]});
    const fields = [];
    const contents = [
        new Label(null, {left: 0, right: 0, top: 20, height: 26, style: titleStyle, string: "ADD CONTRACTION"}),
    ];

    for (let row = 0; row < 2; row++) {
        const top = 54 + row * 50;
        contents.push(new Label(null, {
            left: inset, right: inset, top, height: 18, style: captionStyle,
            string: row === 0 ? "START / HH:MM" : "LASTED / MM:SS",
        }));
        const pair = [];
        for (let column = 0; column < (row === 0 ? 3 : 2); column++) {
            const label = new Label(null, {
                left: row === 0 ? (column === 2 ? 104 : column * 48) : column * 68,
                width: row === 0 ? (column === 2 ? 48 : 40) : 52,
                top: 0, height: 30, style: fieldStyle, skin: fieldSkin,
            });
            fields.push(label);
            pair.push(label);
        }
        pair.push(new Label(null, {left: row === 0 ? 40 : 54, width: 12, top: 0, height: 30, style: fieldStyle, string: ":"}));
        contents.push(new Container(null, {width: row === 0 ? 152 : 120, top: top + 18, height: 30, contents: pair}));
    }

    const save = new Label(null, {
        left: inset, right: inset, bottom: screen.round ? 40 : 28, height: 28,
        style: fieldStyle, skin: fieldSkin, string: "SAVE",
    });
    contents.push(save);
    const content = new Container(null, {left: 0, right: 0, top: 0, bottom: 0, contents});

    function update() {
        for (let index = 0; index < fields.length; index++) {
            fields[index].string = index === 2 ? (values[index] === 0 ? "am" : "pm")
                : index === 0 ? String(values[index]) : pad(values[index]);
            fields[index].state = selected === index ? 1 : 0;
        }
        save.state = selected === 5 ? 1 : 0;
    }

    return {
        content,
        update,
        adjust(direction) {
            if (selected === 5) {
                selected = direction > 0 ? 4 : 0;
            } else if (selected === 0) {
                values[0] = (values[0] - 1 + direction + 12) % 12 + 1;
            } else {
                const limit = selected === 2 ? 2 : 60;
                values[selected] = (values[selected] + direction + limit) % limit;
            }
            update();
        },
        back() {
            if (selected === 0) return false;
            selected--;
            update();
            return true;
        },
        select() {
            if (selected < 5) {
                selected++;
                update();
                return false;
            }
            const date = new Date(opened.getTime());
            date.setHours(values[0] % 12 + values[2] * 12, values[1], 0, 0);
            const error = history.add(Math.floor(date.getTime() / 1000), values[3] * 60 + values[4]);
            return !error;
        },
    };
}
