"""DINOv2 ViT-S/14 encoder for the offline seam experiment."""
import torch
from torch.nn import functional as F

SIDE = 168


class Dino(torch.nn.Module):
    dim = 384

    def __init__(self, source, side=SIDE):
        super().__init__()
        state = torch.load(source, map_location='cpu', weights_only=True)
        assert state['patch_embed.proj.weight'].shape == (self.dim, 3, 14, 14)
        assert state['cls_token'].shape == (1, 1, self.dim)
        assert 'register_tokens' not in state
        for name, value in state.items():
            self.register_buffer(name.replace('.', '__'), value)
        patches = side // 14
        source_grid = round((state['pos_embed'].shape[1] - 1) ** .5)
        positions = state['pos_embed'][:, 1:].reshape((1, source_grid, source_grid, self.dim)).permute(0, 3, 1, 2)
        positions = F.interpolate(positions, scale_factor=(patches + .1) / source_grid, mode='bicubic',
                                  align_corners=False, antialias=False)
        positions = torch.cat((state['pos_embed'][:, :1], positions.flatten(2).transpose(1, 2)), dim=1)
        assert positions.shape == (1, patches**2 + 1, self.dim)
        self.register_buffer('positions', positions)

    def weight(self, name):
        return getattr(self, name.replace('.', '__'))

    def linear(self, x, prefix):
        return F.linear(x, self.weight(prefix + '.weight'), self.weight(prefix + '.bias'))

    def norm(self, x, prefix):
        return F.layer_norm(x, (self.dim,), self.weight(prefix + '.weight'), self.weight(prefix + '.bias'), eps=1e-6)

    def tokens(self, x):
        x = F.conv2d(x, self.weight('patch_embed.proj.weight'), self.weight('patch_embed.proj.bias'),
                     stride=14).flatten(2).transpose(1, 2)
        x = torch.cat((self.weight('cls_token').expand(x.shape[0], -1, -1), x), dim=1) + self.positions
        for block in range(12):
            prefix = f'blocks.{block}'
            batch, tokens, _ = x.shape
            qkv = self.linear(self.norm(x, prefix + '.norm1'), prefix + '.attn.qkv')
            q, k, v = qkv.reshape(batch, tokens, 3, 6, 64).permute(2, 0, 3, 1, 4).unbind(0)
            attend = F.scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape(batch, tokens, self.dim)
            x = x + self.linear(attend, prefix + '.attn.proj') * self.weight(prefix + '.ls1.gamma')
            hidden = F.gelu(self.linear(self.norm(x, prefix + '.norm2'), prefix + '.mlp.fc1'))
            x = x + self.linear(hidden, prefix + '.mlp.fc2') * self.weight(prefix + '.ls2.gamma')
        return self.norm(x, 'norm')

    def forward(self, x):
        return self.tokens(x)[:, 0]

