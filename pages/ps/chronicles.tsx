import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import CustomToastContainer from '@/components/ToastContainer'
import { getMetaConfig } from '@/config/meta'
import type { GoogleDrivePSChronicles } from '@/types'

export default function PSChroniclesPage({
    psChronicles,
}: {
    psChronicles: GoogleDrivePSChronicles
}) {
    return (
        <>
            <Meta {...getMetaConfig('ps/chronicles')} />
            <div className="container mx-auto px-4 py-8">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-4xl font-bold text-primary text-center mb-8">
                        Practice School
                    </h1>
                    <Menu />
                </div>

                <div className="space-y-12 mt-12">
                    <section>
                        <h2 className="text-3xl font-semibold text-center mb-8">
                            PS1 Chronicles ({psChronicles.ps1.length})
                        </h2>
                        <div className="grid md:grid-cols-3 gap-6">
                            {psChronicles.ps1.map(chronicle => (
                                <div
                                    key={chronicle.id}
                                    className="card bg-base-100 shadow-md hover:shadow-lg transition-shadow"
                                >
                                    <div className="card-body p-4">
                                        <h3 className="card-title text-lg">
                                            {chronicle.name}
                                        </h3>
                                        {chronicle.size && (
                                            <p className="text-xs text-gray-400">
                                                Size:{' '}
                                                {Math.round(
                                                    (parseInt(chronicle.size) /
                                                        1024 /
                                                        1024) *
                                                        100
                                                ) / 100}{' '}
                                                MB
                                            </p>
                                        )}
                                        <div className="card-actions justify-end mt-2">
                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() =>
                                                    window.open(
                                                        chronicle.downloadUrl,
                                                        '_blank'
                                                    )
                                                }
                                            >
                                                View
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section>
                        <h2 className="text-3xl font-semibold text-center mb-8">
                            PS2 Chronicles ({psChronicles.ps2.length})
                        </h2>
                        <div className="grid md:grid-cols-3 gap-6">
                            {psChronicles.ps2.map(chronicle => (
                                <div
                                    key={chronicle.id}
                                    className="card bg-base-100 shadow-md hover:shadow-lg transition-shadow"
                                >
                                    <div className="card-body p-4">
                                        <h3 className="card-title text-lg">
                                            {chronicle.name}
                                        </h3>
                                        {chronicle.size && (
                                            <p className="text-xs text-gray-400">
                                                Size:{' '}
                                                {Math.round(
                                                    (parseInt(chronicle.size) /
                                                        1024 /
                                                        1024) *
                                                        100
                                                ) / 100}{' '}
                                                MB
                                            </p>
                                        )}
                                        <div className="card-actions justify-end mt-2">
                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() =>
                                                    window.open(
                                                        chronicle.downloadUrl,
                                                        '_blank'
                                                    )
                                                }
                                            >
                                                View
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
            <CustomToastContainer containerId="psChronicles" />
        </>
    )
}
