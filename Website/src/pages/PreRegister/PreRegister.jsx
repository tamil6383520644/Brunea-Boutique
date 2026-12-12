import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import {
  EmptyState,
  ErrorState,
  LoadingSpinner,
  ConfirmDialog,
} from '../../components/common/StateComponents';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { preRegisterApi } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import PreRegisterCard from '../../components/preRegister/PreRegisterCard';
import { coverOf, formatDate } from '../../utils/preRegister';
import '../../styles/pre-register.css';

const STATUS_LABEL = {
  pending: 'Awaiting confirmation',
  confirmed: 'Confirmed',
  arrived: 'Stock arrived',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function MyPreRegistrations({ regs, onCancel }) {
  if (!regs.length) return null;
  return (
    <Reveal className="mt-5 pt-3">
      <h2 className="section-title mb-4" style={{ fontSize: '1.8rem' }}>
        My <em>Pre-registrations</em>
      </h2>
      <div className="d-flex flex-column gap-3">
        {regs.map((r) => (
          <div key={r._id} className="card-surface p-3 d-flex align-items-center gap-3 flex-wrap">
            <SmartImage
              src={coverOf(r.item_id, r.color)}
              alt={r.title_name}
              style={{ width: 56, height: 70, objectFit: 'cover', borderRadius: 4 }}
              icon="bi-hourglass-split"
            />
            <div className="flex-grow-1" style={{ minWidth: 180 }}>
              {r.item_id ? (
                <Link
                  to={`/pre-register/${r.item_id._id}`}
                  className="fw-semibold"
                  style={{ color: 'inherit' }}
                >
                  {r.title_name}
                </Link>
              ) : (
                <div className="fw-semibold">{r.title_name}</div>
              )}
              <div className="small text-secondary">
                {r.qty} × {formatCurrency(r.price)}
                {r.color && ` · ${r.color}`}
                {r.size && ` · Size ${r.size}`} · Registered {formatDate(r.createdAt)}
                {r.item_id?.expected_date &&
                  r.status !== 'delivered' &&
                  r.status !== 'cancelled' &&
                  ` · Expected by ${formatDate(r.item_id.expected_date)}`}
              </div>
            </div>
            <span className={`prereg-status ${r.status}`}>{STATUS_LABEL[r.status]}</span>
            {r.status === 'pending' && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => onCancel(r)}
              >
                Cancel
              </button>
            )}
          </div>
        ))}
      </div>
    </Reveal>
  );
}

export default function PreRegister() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, isAuthenticated, expireSession } = useAuth();
  const [cancelling, setCancelling] = useState(null);

  const items = useApi(() => preRegisterApi.items(), []);
  const mine = useApi(() => (token ? preRegisterApi.mine(token) : Promise.resolve([])), [token]);

  const collection = searchParams.get('collection') || '';
  const collections = useMemo(() => {
    const map = new Map();
    (items.data || []).forEach(
      (i) => i.collection_id?._id && map.set(i.collection_id._id, i.collection_id.collection_name)
    );
    return [...map.entries()];
  }, [items.data]);
  const shown = (items.data || []).filter(
    (i) => !collection || i.collection_id?._id === collection
  );

  const setCollection = (id) => setSearchParams(id ? { collection: id } : {}, { replace: true });

  const confirmCancel = async () => {
    const reg = cancelling;
    setCancelling(null);
    try {
      await preRegisterApi.cancel(token, reg._id);
      toast.success('Pre-registration cancelled');
      items.reload();
      mine.reload();
    } catch (error) {
      if (error.status === 401) expireSession();
      toast.error(error.message);
    }
  };

  return (
    <>
      <SEO
        title="Pre-register"
        description="Reserve limited pieces before they arrive at BRUNEA. Only a few slots per design — pre-register now and we'll send your order as soon as it lands."
        keywords="pre-order saree, pre-register boutique, limited edition ethnic wear, upcoming collection"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-4">
          <span className="eyebrow justify-content-center d-flex">Limited Slots</span>
          <h1 className="section-title">
            Pre-register <em>Collection</em>
          </h1>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            These pieces are on their way to our studio. Each design has only a few slots — reserve
            yours now and we'll send it to you as soon as the stock arrives.
          </p>
        </Reveal>

        <Reveal className="row g-3 mb-5">
          {[
            {
              icon: 'bi-hand-index-thumb',
              title: 'Reserve',
              text: 'Pick your piece, colour and size while slots last.',
            },
            {
              icon: 'bi-telephone',
              title: 'We confirm',
              text: 'Our team calls you to confirm the details.',
            },
            {
              icon: 'bi-box-seam',
              title: 'We send it',
              text: 'Your order ships as soon as the stock arrives.',
            },
          ].map((s) => (
            <div className="col-md-4" key={s.title}>
              <div className="card-surface prereg-step h-100">
                <i className={`bi ${s.icon}`}></i>
                <h5 className="mt-2 mb-1">{s.title}</h5>
                <p className="small text-secondary mb-0">{s.text}</p>
              </div>
            </div>
          ))}
        </Reveal>

        {collections.length > 1 && (
          <div
            className="d-flex flex-wrap gap-2 justify-content-center mb-4"
            role="group"
            aria-label="Filter by collection"
          >
            <button
              type="button"
              className="prereg-chip"
              aria-pressed={!collection}
              onClick={() => setCollection('')}
            >
              All
            </button>
            {collections.map(([id, name]) => (
              <button
                key={id}
                type="button"
                className="prereg-chip"
                aria-pressed={collection === id}
                onClick={() => setCollection(id)}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {items.loading ? (
          <LoadingSpinner label="Loading pre-register collection..." />
        ) : items.error ? (
          <ErrorState message={items.error.message} />
        ) : shown.length === 0 ? (
          <EmptyState
            icon="bi-hourglass-split"
            title="No pre-register pieces right now"
            message="All slots have been taken. New designs are added regularly — check back soon."
            actionLabel="Shop in-stock collection"
            onAction={() => navigate('/collections')}
          />
        ) : (
          <div className="row g-4">
            {shown.map((item) => (
              <div className="col-6 col-md-4" key={item._id}>
                <PreRegisterCard item={item} />
              </div>
            ))}
          </div>
        )}

        {isAuthenticated ? (
          <MyPreRegistrations regs={mine.data || []} onCancel={setCancelling} />
        ) : (
          <p className="text-center small text-secondary mt-5">
            Already pre-registered? <Link to="/login?redirect=%2Fpre-register">Sign in</Link> to see
            your reservations.
          </p>
        )}
      </div>

      <ConfirmDialog
        show={!!cancelling}
        title="Cancel pre-registration?"
        message={
          cancelling
            ? `Your slot for "${cancelling.title_name}" will be released for other customers.`
            : ''
        }
        confirmLabel="Yes, cancel"
        danger
        onConfirm={confirmCancel}
        onCancel={() => setCancelling(null)}
      />
    </>
  );
}
