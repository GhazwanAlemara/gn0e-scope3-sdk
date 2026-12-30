# gn0e-scope3-sdk

Open-source, zero-dependency Node.js SDK, CLI, and stdio Model Context Protocol (MCP) server for deterministic **Scope 3 GHG emissions calculations** (freight, passenger flights, cloud compute) and **UN CER carbon offset estimates**.

- **License:** Apache-2.0
- **Runtime dependencies:** None (Node 18+ ESM)
- **Electronic UN CER Retirement Certificates:** https://gn0e.com ($6.00/tonne CO2e)

## Quick Start

```bash
npx -y github:GhazwanAlemara/gn0e-scope3-sdk demo
npx -y github:GhazwanAlemara/gn0e-scope3-sdk logistics --weight-kg 12000 --distance-km 850 --method road
npx -y github:GhazwanAlemara/gn0e-scope3-sdk flight --passengers 2 --distance-km 6500 --cabin business
npx -y github:GhazwanAlemara/gn0e-scope3-sdk cloud --hours 10000 --provider gcp
npx -y github:GhazwanAlemara/gn0e-scope3-sdk quote --tonnes 5.5 --type reforestation
```

## MCP Client Configuration

```json
{
  "mcpServers": {
    "gn0e-scope3": {
      "command": "npx",
      "args": ["-y", "github:GhazwanAlemara/gn0e-scope3-sdk", "mcp-stdio"]
    }
  }
}
```

For audited electronic retirement certificates and Registry serial numbers, visit https://gn0e.com.
