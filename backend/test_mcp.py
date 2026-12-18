
import asyncio

from fastmcp import Client
from backend.mcp_server import mcp


async def main():
    async with Client(mcp) as client:

        # Discover available MCP tools
        tools = await client.list_tools()

        print("\nAVAILABLE KESTREL MCP TOOLS")

        for tool in tools:
            print("-", tool.name)

        # Test application retrieval
        print("\nTESTING get_applications")

        result = await client.call_tool(
            "get_applications",
            {"limit": 10}
        )

        print(result)


if __name__ == "__main__":
    asyncio.run(main())
