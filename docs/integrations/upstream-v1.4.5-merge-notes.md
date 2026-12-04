# openGym v1.4.5 merge notes

## SparkyFitness body data access

Scoped API tokens, remote MCP, and trainer sharing can read SparkyFitness
weight and measurements only with the matching bodyweight or measurements
grant. The projection is read-only, does not include the source's weight
target, and is never copied into the native profile. Echoing unchanged data
does not prevent other authorized profile writes.

The remote MCP tools are `get_bodyweight` and `get_measurements`. Each tool
refreshes the authorized data on demand, even if only the SparkyFitness
measurements changed. Trainer body-data grants are effectively capped at view
while the member uses the SparkyFitness source. Native body data for unpaired
profiles, workout sync, and the openGym App's body view are unchanged.
