import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getPackages } from "../fetcher/cache-manager.js";
import { VERSION_TABLE } from "../versions.js";

/**
 * Well-known class descriptions — manually curated for common CNPC API classes.
 * These provide AI with quick context about what each interface does.
 */
const CLASS_DESCRIPTIONS: Record<string, string> = {
  // Core
  NpcAPI: "Main API entry point, get via API.getIAPI(). Access handlers, clone NPCs, spawn entities.",
  ICustomNpc: "The NPC entity. Control AI, dialog, name, position, combat, movement, faction, etc.",
  IPlayer: "A player entity. Quests, factions, inventory, GUI, messaging, exp, gamemode.",
  IWorld: "The world/dimension. Spawn entities, get/set blocks, time, weather, explosions.",
  IEntity: "Base entity interface. Position, motion, tags, riding, NBT, world.",
  IEntityLivingBase: "Living entity (has health). Potions, health, armor, attack, speed.",
  IEntityLiving: "AI-capable living entity. Extends IEntityLivingBase (1.16+).",

  // Items & Blocks
  IItemStack: "An item stack. Get/set NBT, damage, count, name, enchantments.",
  IBlock: "A block in the world. Get/set metadata, tile entity, block state.",
  IContainer: "Inventory container. Get/set items by slot, count slots.",

  // Data & Config
  INbt: "NBT compound tag wrapper. Read/write integers, strings, lists, compounds.",
  IPos: "A position (x, y, z). Distance calculations, directional offsets.",
  IData: "Persistent data storage (storeddata). Survives server restart.",
  ITempData: "Temporary data storage (tempdata). Cleared on entity unload.",

  // Events
  "NpcEvent": "Base NPC event. Sub-classes: InteractEvent, DamagedEvent, DiedEvent, InitEvent, etc.",
  "PlayerEvent": "Player-triggered events. Sub-classes: PickUpEvent, ChatEvent, LoginEvent, etc.",
  "CustomGuiEvent": "Custom GUI events. ButtonClick, SlotClick, ScrollClick, Close.",

  // NPC Data
  INpcAdvanced: "NPC advanced settings (lines, job, role, etc.).",
  INpcAi: "NPC AI configuration (wander, return, attack, shelter, speed).",
  INpcInventory: "NPC equipment and drop configuration.",
  INpcStats: "NPC stats (health, armor, attack damage, resistances).",

  // Handlers
  IFactionHandler: "Manage factions. Get/create/delete factions.",
  IDialogHandler: "Manage dialogs.",
  IQuestHandler: "Manage quests.",
  IRecipeHandler: "Manage custom recipes.",
  ICloneHandler: "Manage NPC clones (stored NPC templates).",

  // GUI
  ICustomGui: "Create custom GUIs with buttons, labels, slots, textures.",
  ICustomGuiComponent: "Base component in a custom GUI.",
  IButton: "A clickable button in custom GUI.",
  ILabel: "Text label in custom GUI.",
  ITexturedRect: "Textured rectangle in custom GUI.",
  ITextField: "Text input field in custom GUI.",
  IScroll: "Scrollable list in custom GUI.",
  IItemSlot: "Item slot in custom GUI.",
};

export function registerGetApiOverviewTool(server: McpServer): void {
  server.tool(
    "get_api_overview",
    "Get a quick-reference overview of all CustomNPCs API classes with brief descriptions of what each one does. Call this first to understand what's available before diving into specific classes.",
    {
      version: z
        .string()
        .describe('Minecraft version (e.g. "1.12.2", "1.16.5", "1.20.1")'),
    },
    async ({ version }) => {
      try {
        const packages = await getPackages(version);

        const lines: string[] = [];
        lines.push(`CustomNPCs API Overview (MC ${version}):`);
        lines.push("");

        for (const pkg of packages) {
          lines.push(`── ${pkg.name} ──`);
          for (const cls of pkg.classes) {
            const desc = CLASS_DESCRIPTIONS[cls] ?? "";
            if (desc) {
              lines.push(`  ${cls} — ${desc}`);
            } else {
              lines.push(`  ${cls}`);
            }
          }
          lines.push("");
        }

        lines.push("Use lookup_class(version, class_name) to see full method list for any class.");

        return { content: [{ type: "text", text: lines.join("\n") }] };
      } catch (err: any) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );
}
