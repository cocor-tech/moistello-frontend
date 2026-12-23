import { SupportedNetwork } from "./network/config"

/**
 * Stellar Expert link construction — the single place explorer URLs are built.
 *
 * Network mapping (Stellar Expert path segments):
 * - "testnet" -> https://stellar.expert/explorer/testnet/...
 * - "mainnet" -> https://stellar.expert/explorer/public/...
 *   (Stellar Expert calls the public network "public", not "mainnet".)
 *
 * Callers must pass the configured network (`STELLAR_NETWORK` from
 * `@/lib/constants`, driven by `NEXT_PUBLIC_STELLAR_NETWORK`) so links follow
 * the deployment instead of a hardcoded network. The `"testnet"` default only
 * exists for callers/tests that genuinely mean testnet; production UI code
 * should always pass `STELLAR_NETWORK` explicitly. Any value other than the
 * exact string `"mainnet"` resolves to the testnet segment.
 *
 * Boundary behaviour: the hash/address is trimmed and URI-encoded as a single
 * path segment, so stray whitespace or characters such as `/`, `?`, `#`
 * cannot change the path structure of the generated link. These helpers do
 * not validate that a hash/address exists on-chain and do not throw on empty
 * input — an empty value yields a link ending in `/tx/` or `/account/`, so
 * callers should only render a link when they actually have a value.
 */

function explorerSegment(network: SupportedNetwork): string {
  return network === "mainnet" ? "public" : "testnet"
}

function encodeSegment(value: string): string {
  return encodeURIComponent(value.trim())
}

/**
 * Returns the Stellar Expert explorer URL for a given transaction hash.
 * @param txnHash - The transaction hash.
 * @param network - "testnet" | "mainnet", defaults to "testnet".
 *   Pass `STELLAR_NETWORK` so the link uses the configured network.
 * @example getExplorerTxUrl(hash, "mainnet")
 *   // "https://stellar.expert/explorer/public/tx/<hash>"
 * @example getExplorerTxUrl(hash, "testnet")
 *   // "https://stellar.expert/explorer/testnet/tx/<hash>"
 */
export function getExplorerTxUrl(
  txnHash: string,
  network: SupportedNetwork = "testnet"
): string {
  return `https://stellar.expert/explorer/${explorerSegment(network)}/tx/${encodeSegment(txnHash)}`
}

/**
 * Returns the Stellar Expert explorer URL for a given account address.
 * @param address - The Stellar account address.
 * @param network - "testnet" | "mainnet", defaults to "testnet".
 *   Pass `STELLAR_NETWORK` so the link uses the configured network.
 * @example getExplorerAddressUrl(address, "mainnet")
 *   // "https://stellar.expert/explorer/public/account/<address>"
 * @example getExplorerAddressUrl(address, "testnet")
 *   // "https://stellar.expert/explorer/testnet/account/<address>"
 */
export function getExplorerAddressUrl(
  address: string,
  network: SupportedNetwork = "testnet"
): string {
  return `https://stellar.expert/explorer/${explorerSegment(network)}/account/${encodeSegment(address)}`
}
