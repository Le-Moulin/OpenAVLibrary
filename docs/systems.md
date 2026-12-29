# Rack and connector inventory

[systems.json](../site/data/systems.json) is a standalone array. Join by `id` to [hardware](../site/data/hardware.json) when a match exists. Controllers, switchers and routers can appear here independently. Each record includes its verification date and primary sources with section or page references. A null part number means that a specific order code was unverified or varies by region.

## Planning a rack

`size` uses metres in width, height, depth order. Check `sizeNote` for the measurement boundary. Panasonic specifies the bare cabinet here, while the hardware catalogue has a different height allowance. Keep both records intact. Allow additional room for cables, supports and ventilation.

`rackWidth` is the nominal fraction of a standard rack row. `rackU` is the manufacturer's stated vertical occupancy. Null covers unknown occupancy and equipment without a rack rating. The [VX1000 drawing](https://oss.novastar.tech/uploads/2023/11/VX1000-All-in-One-Controller-Specifications-V1.5.0.pdf#page=8) includes feet in its 50.1 mm height. The [manual](https://oss.novastar.tech/uploads/2025/06/VX1000-All-in-One-Controller-User-Manual-V1.5.0.pdf#page=7) confirms 19-inch mounting. Confirm spacing before allocating rows.

## Counting physical sockets

[systems.mjs](../site/systems.mjs) exports three pure helpers.

- `portCount(device)` totals the sockets documented on the base device, including power. Optional boards and embedded channels add no sockets.
- `expandPorts(device)` returns one row per socket, retaining the group ID in `group` and adding a one-based `index`. Pair its local ID with a device instance ID for patching. Array order and index carry no spatial meaning. `face` identifies the panel. `position: null` means no verified coordinates.
- `rackUnits(devices)` sums dedicated rows, returning null if any occupancy is unavailable. Shared shelves require a separate layout check.

Direction follows the signal or control chain from the device perspective. `io` includes reversible roles. Read `note` for mode constraints. A connector match alone cannot establish compatibility.

| Primary reference | Check before patching |
| --- | --- |
| [ATEM 1 M/E Constellation HD](https://www.blackmagicdesign.com/uk/products/atemconstellation/techspecs/W-APS-25) | Ten SDI inputs, six assignable outputs and one separate multiview. The two RJ45 sockets handle control and intercom separately. |
| [Videohub 10×10 12G](https://www.blackmagicdesign.com/uk/products/blackmagicvideohub/techspecs/W-VHS-06) | The reference loop uses two BNCs in addition to the twenty routed sockets. |
| [VX1000 V1.5.0, printed pp. 3–5](https://oss.novastar.tech/uploads/2023/11/VX1000-All-in-One-Controller-Specifications-V1.5.0.pdf#page=4) | Ten LED outputs share pixel capacity. Control uses its own RJ45. OPT 1 changes direction depending on the peer. |
| [Panasonic PT-RQ25K series](https://docs.connect.panasonic.com/projector/products/rq25k/spec/) and [manual DPQP1406ZF/X1, pp. 36–38](https://bizpartner.panasonic.net/public/ppr/file_view/208536#page=36) | Only the RZ24K and RZ17K in this group offer the additional 3D sync roles on the same pair of BNCs. |

Run `node --test tools/systems.test.mjs` after updating the inventory.
