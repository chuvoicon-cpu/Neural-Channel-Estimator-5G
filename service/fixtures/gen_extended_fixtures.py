"""Optional extended fixture generator (saves separate `extended_*.npz` files).

Requires `torch` and `sionna` (Full PHY Research environment). Does NOT overwrite
the committed `low.npz`, `mid.npz`, `high.npz` fixtures.
"""

from __future__ import annotations

import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

BUCKETS = {"low": -2.0, "mid": 8.0, "high": 14.0}
BATCH = 8


def main() -> None:
    try:
        import torch
        from sionna.phy.nr import PUSCHLSChannelEstimator
        from src.baseline import ebno_to_no
        from src.train import build_training_link
    except ImportError as exc:
        raise SystemExit(
            f"Full PHY mode requires torch + sionna ({exc}). Install requirements.txt first."
        ) from exc

    torch.manual_seed(7)
    pusch_config, transmitter, channel = build_training_link()
    ls_nn = PUSCHLSChannelEstimator(
        transmitter.resource_grid,
        dmrs_length=pusch_config.dmrs.length,
        dmrs_additional_position=pusch_config.dmrs.additional_position,
        num_cdm_groups_without_data=pusch_config.dmrs.num_cdm_groups_without_data,
        interpolation_type="nn",
    )
    ls_lin = PUSCHLSChannelEstimator(
        transmitter.resource_grid,
        dmrs_length=pusch_config.dmrs.length,
        dmrs_additional_position=pusch_config.dmrs.additional_position,
        num_cdm_groups_without_data=pusch_config.dmrs.num_cdm_groups_without_data,
        interpolation_type="lin",
    )

    out_dir = os.path.dirname(__file__)
    for bucket, snr_db in BUCKETS.items():
        with torch.no_grad():
            x, bits = transmitter(BATCH)
            no = ebno_to_no(snr_db)
            y, h_perfect = channel(x, no)
            h_ls_nn, err_var_nn = ls_nn(y, no)
            h_ls_lin, err_var_lin = ls_lin(y, no)

        out_path = os.path.join(out_dir, f"extended_{bucket}.npz")
        np.savez(
            out_path,
            x_tx=x.numpy(),
            y_rx=y.numpy(),
            bits=bits.numpy(),
            h_perfect=h_perfect.numpy(),
            h_ls_nn=h_ls_nn.numpy(),
            h_ls_lin=h_ls_lin.numpy(),
            err_var_nn=err_var_nn.numpy(),
            err_var_lin=err_var_lin.numpy(),
            no=np.float32(no),
            snr_db=np.float32(snr_db),
        )
        print(f"Saved extended fixture: {out_path}")


if __name__ == "__main__":
    main()
