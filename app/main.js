const net = require("net");

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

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
        const command = args[0]?.toUpperCase();
        if (command === "PING") {
            connection.write("+PONG\r\n");
          } else if (command === "ECHO") {
            const message = args[1] || "";
            connection.write(`$${message.length}\r\n${message}\r\n`);
          } else {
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
