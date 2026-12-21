"""Optional loopback-only WebSocket classroom relay. Run beside npm start."""
import asyncio
import os
import re

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

ORIGIN = "http://127.0.0.1:" + str(int(os.environ.get("DSA_PORT", "4173")))
receivers = {}


async def relay(ws):
    route = re.fullmatch(r"/([0-9a-f]{32})/(sender|recipient)", ws.request.path)
    if not route:
        await ws.close(1008, "Invalid demonstration route")
        return
    room, role = route.groups()
    try:
        if role == "recipient":
            if room in receivers:
                await ws.close(1008, "Already paired")
                return
            receivers[room] = ws
            try:
                await ws.send("ready")
                await asyncio.wait_for(ws.wait_closed(), timeout=12)
            finally:
                receivers.pop(room, None)
        else:
            target = receivers.get(room)
            if target is None:
                await ws.close(1008, "Missing recipient")
                return
            packet = await asyncio.wait_for(ws.recv(), timeout=5)
            if isinstance(packet, bytes):
                await target.send(packet)
    except (asyncio.TimeoutError, ConnectionClosed):
        pass


async def main():
    async with serve(relay, "127.0.0.1", 4189, origins=[ORIGIN], compression=None,
                     max_size=2048, open_timeout=4, close_timeout=2):
        print(f"Chat demonstration relay ready for {ORIGIN}", flush=True)
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
