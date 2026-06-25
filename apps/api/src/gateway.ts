import { GatewayClient } from "@waasw/shared";
import { env } from "./env.js";

export const gateway = new GatewayClient(env.gatewayUrl, env.internalToken);
