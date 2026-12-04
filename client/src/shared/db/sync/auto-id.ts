import Dexie from "dexie";

import type { ExtendableVersion } from "dexie";

export function register_auto_id_middleware(db: Dexie): void {
    const tables = new Set<string>();
    const version_prototype: ExtendableVersion = db.Version.prototype;
    const parse_stores_spec = version_prototype._parseStoresSpec;

    version_prototype._parseStoresSpec = function (stores, schema) {
        const normalized: typeof stores = {};
        tables.clear();

        for (const [name, specification] of Object.entries(stores)) {
            const source = specification?.trimStart();

            if (source?.startsWith("@")) {
                tables.add(name);
                normalized[name] = source.slice(1);
            } else {
                normalized[name] = specification;
            }
        }

        parse_stores_spec.call(this, normalized, schema);
    };

    db.use({
        stack: "dbcore",
        name: "AutoIdMiddleware",
        create(core) {
            return {
                ...core,
                table(name) {
                    const table = core.table(name);

                    if (!tables.has(name)) {
                        return table;
                    }

                    const { keyPath, extractKey } = table.schema.primaryKey;

                    if (typeof keyPath !== "string") {
                        throw new Dexie.SchemaError(`Table ${name}: @ requires a single key path.`);
                    }

                    return {
                        ...table,
                        mutate(request) {
                            if (request.type !== "add" && request.type !== "put") {
                                return table.mutate(request);
                            }

                            const values = request.values.map((value) => {
                                if (extractKey?.(value) !== undefined) {
                                    return value;
                                }

                                const document = structuredClone(value);
                                Dexie.setByKeyPath(document, keyPath, crypto.randomUUID());
                                return document;
                            });

                            return table.mutate({ ...request, values });
                        }
                    };
                }
            };
        }
    });
}
