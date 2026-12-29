# Upstream observations and product identity

The [monthly job](../.github/workflows/upstream.yml) compares Git object IDs with [the pinned baseline](../upstream/netbox.json) from [NetBox Device Type Library](https://github.com/netbox-community/devicetype-library). Scope is one manufacturer directory, one switch and the root licence. It reads four metadata responses, runs no upstream code and has no write permission. Run `python3 tools/upstream.py` with an authenticated GitHub CLI. A failure is an unknown state. Download changes.json from the workflow run to see added, changed and removed paths.

1. Review the exact compared revision and any licence change first. Check embedded third-party material independently. Do not copy upstream images or text by default.
2. Resolve a candidate to a variant using manufacturer, part number, region, options and revision. A model name alone is insufficient. Verify each proposed fact against the manufacturer's exact manual, keeping the page and date. Record conflicts instead of overwriting.
3. Example: the [pinned ATEM record](https://github.com/netbox-community/devicetype-library/blob/3e93a32886b8cdad9e0aa6d04fe75fc8db25a7f5/device-types/Blackmagicdesign/atem-constellation-1-m-e-hd.yaml) suggests twelve SDI inputs. [Blackmagic](https://www.blackmagicdesign.com/uk/products/atemconstellation/techspecs/W-APS-25) specifies ten. The systems extension tests ten.
4. Review the diff, run validation and advance the revision and path hashes in a separate reviewed commit. Preserve unresolved differences in the review record. A deletion triggers review, never automatic deletion of a product. Avoid a dependency on a live remote branch at runtime.

## Identifiers

Keep OAVL IDs stable. Optional identifiers preserve string value, type, issuer, market, checked date and evidence URL. An MPN belongs to a manufacturer. A SKU belongs to a particular seller and may be reused. A GTIN describes a trade item at a given packaging level. Preserve leading zeros. Checksum validation detects some typos. Verify assignment separately with [GS1](https://www.gs1.org/services/verified-by-gs1). One optic can have multiple throw profiles for different projector families. Never merge those records by code alone. Keep serial numbers, private inventory references and prices out of this extension.
