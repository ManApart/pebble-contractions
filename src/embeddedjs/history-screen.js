import {} from "piu/MC";

export default function createHistoryScreen(history, clock, duration) {
    const inset = screen.round ? 48 : 12;
    const rowCount = screen.round ? 3 : 4;
    const rowHeight = screen.round ? 42 : 36;
    const top = screen.round ? 68 : 60;
    const rows = [];
    let offset = 0;
    let selected = 0;
    let confirmation = null;
    const captionStyle = new Style({font: "bold 14px Gothic", color: "silver", horizontal: "center"});
    const valueStyle = new Style({font: "18px Gothic", color: ["white", "black"], horizontal: "center"});
    const titleStyle = new Style({font: "bold 18px Gothic", color: "white", horizontal: "center"});
    const divider = new Skin({fill: "gray"});
    const rowSkin = new Skin({fill: ["black", "white"]});

    const contents = [
        new Label(null, {
            left: 0, right: 0, top: screen.round ? 24 : 12, height: 26,
            style: titleStyle, string: "HISTORY",
        }),
        new Container(null, {
            left: inset, right: inset, top: top - 20, height: 18,
            contents: columns(captionStyle, ["START", "LASTED", "APART"], 18),
        }),
    ];

    for (let index = 0; index < rowCount; index++) {
        const labels = columns(valueStyle, ["", "", ""], 28);
        const container = new Container(null, {
            left: inset, right: inset, top: top + index * rowHeight, height: rowHeight,
            skin: rowSkin,
            contents: [
                ...labels,
                new Content(null, {left: 0, right: 0, bottom: 0, height: 1, skin: divider}),
            ],
        });
        rows.push({labels, container, index: null});
        contents.push(container);
    }

    const position = new Label(null, {
        left: 0, right: 0, bottom: screen.round ? 24 : 4, height: 18, style: captionStyle,
    });
    const empty = new Label(null, {
        left: 0, right: 0, height: 26, style: valueStyle, string: "NO HISTORY",
    });
    contents.push(position, empty);

    const screenContent = new Container(null, {
        left: 0, right: 0, top: 0, bottom: 0, contents,
    });

    function showConfirmation(index) {
        confirmation = new Container(null, {
            left: inset, right: inset, height: 95,
            skin: new Skin({fill: "black", stroke: "white", borders: {left: 1, right: 1, top: 1, bottom: 1}}),
            contents: [
                new Label(null, {left: 0, right: 0, top: 4, height: 26, style: titleStyle, string: index < 0 ? "DELETE ALL?" :"DELETE?"}),
                new Label(null, {
                    left: 0, right: 0, top: 30, height: 26, style: valueStyle,
                    string: index < 0 ? ""
                        : clock(history.starts[index], true) + " / " + duration(history.durations[index]),
                }),
                new Label(null, {
                    left: 0, right: 0, top: 65, height: 18, style: captionStyle,
                    string: "SELECT: YES / BACK: NO",
                }),
            ],
        });
        screenContent.add(confirmation);
    }

    function dismissConfirmation() {
        screenContent.remove(confirmation);
        confirmation = null;
    }

    function update() {
        const count = history.durations.length;
        const itemCount = count + 1;
        selected = Math.max(0, Math.min(selected, itemCount - 1));
        offset = Math.min(offset, Math.max(0, itemCount - rowCount));
        if (selected < offset) offset = selected;
        if (selected >= offset + rowCount) offset = selected - rowCount + 1;
        empty.visible = count === 0;
        for (let row = 0; row < rowCount; row++) {
            const item = offset + row;
            const index = count - 1 - item;
            const {labels, container} = rows[row];
            const state = index >= -1 && offset + row === selected ? 1 : 0;
            container.state = state;
            container.visible = index >= -1;
            for (const label of labels) label.state = state;
            if (rows[row].index !== index) {
                rows[row].index = index;
                labels[0].coordinates = index === -1
                    ? {left: 0, right: 0, top: 0, height: 28}
                    : {left: 0, width: 72, top: 0, height: 28};
                labels[0].string = index === -1 ? "DELETE ALL" : index >= 0 ? clock(history.starts[index], true) : "";
                labels[1].string = index >= 0 ? duration(history.durations[index]) : "";
                labels[2].string = index >= 0
                    ? (index > 0 ? duration(history.starts[index] - history.starts[index - 1]) : "--:--")
                    : "";
            }
        }
        position.string = selected === count ? "" : `${selected + 1} / ${count}`;
    }

    return {
        content: screenContent,
        update,
        scroll(direction) {
            if (confirmation) return;
            const itemCount = history.durations.length + 1;
            const next = (selected + direction + itemCount) % itemCount;
            if (next === selected) return;
            selected = next;
            update();
        },
        select() {
            const count = history.durations.length;
            const index = count - 1 - selected;
            if (!confirmation) {
                showConfirmation(index);
            } else {
                // Release the dialog before allocating serialized history strings.
                dismissConfirmation();
                if (index < 0) history.deleteAll();
                else history.delete(index);
                for (const row of rows) row.index = null;
                update();
            }
        },
        cancelDelete() {
            if (!confirmation) return false;
            dismissConfirmation();
            return true;
        },
    };
}

function columns(style, strings, height) {
    return [
        new Label(null, {left: 0, width: 72, top: 0, height, style, string: strings[0]}),
        new Label(null, {left: 72, width: 44, top: 0, height, style, string: strings[1]}),
        new Label(null, {right: 0, width: 44, top: 0, height, style, string: strings[2]}),
    ];
}
