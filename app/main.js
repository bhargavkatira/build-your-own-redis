const net = require("net");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");
const store = {}; // Simple in-memory key-value store

// Uncomment this block to pass the first stage
const server = net.createServer((connection) => {

    // Handle connection
    connection.on("data", (data) => {

        const lines = data.toString().split("\r\n");

        if (lines[0].startsWith("*")) {
            const argc = parseInt(lines[0].slice(1), 10);

            const args = [];

            // RESP structure follows the pattern of alternating $len + data
            for (let i = 2; i < lines.length; i += 2) {
                if (lines[i]) {
                    args.push(lines[i]);
                }
            }
            console.log(args, 28);

            const command = args[0]?.toUpperCase();
            if (command === "PING") {
                connection.write("+PONG\r\n");
            } else if (command === "ECHO") {
                const message = args[1] || "";
                connection.write(`$${message.length}\r\n${message}\r\n`);
            }

            else if (command === "SET") {
                const key = args[1];
                const value = args[2];
                if (!key && value === undefined) {
                    connection.write("+OK\r\n");
                }

                let expiresAt = null;

                if (args.length > 3) {
                    const option = args[3].toUpperCase();
                    const ttlValue = parseInt(args[4], 10);

                    if (option === "PX") {
                        if (isNaN(ttlValue)) {
                            connection.write("-ERR PX value is not an integer\r\n")
                        }
                        expiresAt = Date.now() + ttlValue
                    }
                    else if (option === "EX") {
                        if (isNaN(ttlValue)) {
                            connection.write("-ERR EX value is not an integer\r\n")
                        }
                        expiresAt = Date.now() + ttlValue
                    }
                }
                store[key] = {
                    value,
                    expiresAt,
                };

                connection.write("+OK\r\n");

            } else if (command === "GET") {
                const key = args[1];
                if (!key) {
                    connection.write("-ERR wrong number of arguments for 'GET'\r\n");
                    return;
                }

                const entry = store[key]

                if (!entry) {
                    connection.write("-1\r\n")
                }

                if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
                    delete store[key];
                    connection.write("$-1\r\n");
                } else {
                    const value = entry.value;
                    connection.write(`$${value.length}\r\n${value}\r\n`);
                }

            } else if (command === "RPUSH") {
                const key = args[1];
                const values = args.slice(2);

                if (!store[key]) {
                    // Key doesn't exist — create new list
                    store[key] = [];
                }
                if (!Array.isArray(store[key])) {
                    // If the key exists but is not a list
                    connection.write("-ERR Operation against a key holding the wrong kind of value\r\n");
                    return;
                }

                for (const value of values) {
                    store[key].push(value);
                }

                const length = store[key].length;

                // Return RESP integer
                connection.write(`:${length}\r\n`);
            } else if (command === "LRANGE") {
                const key = args[1];
                const start = parseInt(args[2], 10);
                const stop = parseInt(args[3], 10);

                if (!store[key] || !Array.isArray(store[key])) {
                    connection.write("*0\r\n");
                    return;
                }

                const list = store[key];

                if (isNaN(start) || isNaN(stop) || start > stop || start >= list.length) {
                    connection.write("*0\r\n");
                    return;
                }

                const clampedStop = Math.min(stop, list.length - 1);
                const range = list.slice(start, clampedStop + 1);

                let response = `*${range.length}\r\n`;
                for (const item of range) {
                    response += `$${item.length}\r\n${item}\r\n`;
                }

                connection.write(response);
            }
            else {
                connection.write("-ERR unknown command\r\n");
            }

        } else {
            connection.write("-ERR invalid RESP format\r\n");
        }
    });

    connection.on("end", () => {
        console.log("Client disconnected");
    });
});
//
server.listen(6379, "127.0.0.1");
