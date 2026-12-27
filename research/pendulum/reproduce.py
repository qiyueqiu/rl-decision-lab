"""在空目录运行本脚本，生成第 4 章的小预算复验数据。"""
import csv
import hashlib
from pathlib import Path
import random
import sys
import numpy as np
import torch
from models import SACContinuous, CQL

# 运行脚本时可以从空输出目录指向原位置，不必复制或修改随书数据。
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "course"))
from rl_pendulum import Pendulum

torch.set_num_threads(1)
params = (3, 128, 1, 2., 3e-4, 3e-3, 3e-4, -1, .005, .99, torch.device('cpu'))
fields = ['states', 'actions', 'rewards', 'next_states', 'dones']


def reset(seed):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    return Pendulum(seed)


def collect():
    env = reset(0)
    policy = SACContinuous(*params)
    # 采集方式固定，新增对照仍然读取同一批行为数据。
    policy.actor.legacy_density = True
    rows = []
    for _ in range(20):
        s = env.reset()
        for _ in range(200):
            a = policy.take_action(s)
            ns, r, done, _ = env.step(a)
            rows.append((s, a, r, ns, done))
            s = ns
            if len(rows) > 1000:
                batch = zip(*random.sample(rows, 64))
                policy.update(dict(zip(fields, map(np.asarray, batch))))
    np.savez_compressed('replay.npz', **dict(zip(fields, map(np.asarray, zip(*rows)))))


def trial(data, seed, width, beta, steps=1000, *, legacy_density=False):
    env = reset(seed)
    agent = CQL(*params, beta, 5)
    agent.width = width
    agent.actor.legacy_density = legacy_density
    generator = np.random.default_rng(seed)
    for _ in range(steps):
        ids = generator.choice(len(data['states']), 64, replace=False)
        agent.update({k: v[ids] for k, v in data.items()})
    # 所有组共享起点和策略采样噪声，测试数据不写回
    env.seed(417)
    torch.manual_seed(418)
    for episode in range(20):
        s, total, edge = env.reset(), 0., 0
        for _ in range(200):
            a = agent.take_action(s)
            s, r, _, _ = env.step(a)
            total += r
            edge += abs(a[0]) > 1
        yield episode, total, edge / 200


def compare(data, filename, arms, *, legacy_density):
    with open(filename, 'x', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(['seed', 'arm', 'episode', 'return', 'edge'])
        for seed in [71, 72]:
            for arm, width, beta in arms:
                for row in trial(data, seed, width, beta, legacy_density=legacy_density):
                    writer.writerow([seed, arm, *row])
                print(seed, arm, flush=True)


if __name__ == '__main__':
    if any(Path(file).exists() for file in ('pilot.csv', 'density.csv', 'replay.npz')):
        raise SystemExit('请在空目录里复跑，保留原始结果。')
    collect()
    data = dict(np.load('replay.npz'))
    print(hashlib.sha256(Path('replay.npz').read_bytes()).hexdigest())
    compare(data, 'pilot.csv', [('A', 1, 5), ('B', 2, 5), ('C', 1, 0)], legacy_density=True)
    compare(data, 'density.csv', [('D', 1, 5), ('E', 2, 5)], legacy_density=False)
